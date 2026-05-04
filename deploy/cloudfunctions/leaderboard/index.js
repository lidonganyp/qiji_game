// server/runtime/cloudFunctionDispatch.ts
async function dispatchCloudFunction(service, event) {
  const action = event?.action;
  if (typeof action !== "string" || action.length === 0) {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  const handler = service[action];
  if (typeof handler !== "function") {
    return {
      ok: false,
      errorCode: "ERR_UNKNOWN_ACTION",
      messageKey: "error.unknown_action"
    };
  }
  return handler.call(service, event.data);
}

// shared/domain/leaderboard.ts
function createLeaderboardState(type) {
  return { type, entries: [], lastUpdatedAt: 0 };
}
function updateLeaderboard(state, roleId, roleName, value, guildName, nowMs = 0) {
  const filtered = state.entries.filter((e) => e.roleId !== roleId);
  const newEntry = {
    rank: 0,
    roleId,
    roleName,
    value,
    guildName
  };
  const allEntries = [...filtered, newEntry];
  allEntries.sort((a, b) => b.value - a.value);
  const ranked = allEntries.map((e, i) => ({ ...e, rank: i + 1 }));
  const newRank = ranked.find((e) => e.roleId === roleId)?.rank ?? 0;
  return {
    state: { ...state, entries: ranked, lastUpdatedAt: nowMs },
    newRank
  };
}
function queryLeaderboard(state, roleId, page, pageSize) {
  const start = (page - 1) * pageSize;
  const paged = state.entries.slice(start, start + pageSize);
  const myEntry = state.entries.find((e) => e.roleId === roleId);
  return {
    entries: paged,
    myRank: myEntry?.rank ?? 0,
    myValue: myEntry?.value ?? 0,
    total: state.entries.length,
    page
  };
}

// server/cloudfunctions/leaderboard/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeLeaderboardCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeLeaderboardCloudFunction = class {
  leaderboards = /* @__PURE__ */ new Map();
  getState(type) {
    let state = this.leaderboards.get(type);
    if (!state) {
      state = createLeaderboardState(type);
      this.leaderboards.set(type, state);
    }
    return state;
  }
  query(request) {
    const state = this.getState(request.type);
    const page = Number.isInteger(request.page) && request.page && request.page > 0 ? request.page : 1;
    const pageSize = Number.isInteger(request.pageSize) && request.pageSize && request.pageSize > 0 ? Math.min(request.pageSize, 100) : 20;
    const result = queryLeaderboard(state, request.meta.roleId, page, pageSize);
    return { ok: true, data: { ...result, type: request.type } };
  }
  update(request) {
    if (request.roleId !== request.meta.roleId) {
      return { ok: false, errorCode: "ERR_ROLE_MISMATCH", messageKey: "error.role_mismatch" };
    }
    if (!Number.isFinite(request.value) || !Number.isInteger(request.value) || request.value < 0) {
      return { ok: false, errorCode: "ERR_INVALID_LEADERBOARD_VALUE", messageKey: "error.invalid_leaderboard_value" };
    }
    const state = this.getState(request.type);
    const result = updateLeaderboard(state, request.roleId, request.roleName, request.value, request.guildName);
    this.leaderboards.set(request.type, result.state);
    return { ok: true, data: { newRank: result.newRank } };
  }
};
export {
  FakeLeaderboardCloudFunction,
  main
};
