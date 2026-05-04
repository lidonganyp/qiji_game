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

// shared/domain/element.ts
var ELEMENT_DEFINITIONS = [
  { elementType: "fire", name: "\u706B", strongAgainst: ["ice", "wind", "poison"], weakAgainst: ["thunder", "dark", "blood"], baseDamageMod: 1, descriptionKey: "element.fire" },
  { elementType: "ice", name: "\u51B0", strongAgainst: ["fire", "thunder", "blood"], weakAgainst: ["dark", "wind", "poison"], baseDamageMod: 1, descriptionKey: "element.ice" },
  { elementType: "thunder", name: "\u96F7", strongAgainst: ["fire", "dark", "poison"], weakAgainst: ["ice", "wind", "light"], baseDamageMod: 1, descriptionKey: "element.thunder" },
  { elementType: "wind", name: "\u98CE", strongAgainst: ["thunder", "dark", "light"], weakAgainst: ["fire", "poison", "blood"], baseDamageMod: 1, descriptionKey: "element.wind" },
  { elementType: "dark", name: "\u6697", strongAgainst: ["ice", "light", "blood"], weakAgainst: ["thunder", "wind", "poison"], baseDamageMod: 1, descriptionKey: "element.dark" },
  { elementType: "light", name: "\u5149", strongAgainst: ["thunder", "dark", "blood"], weakAgainst: ["wind", "ice", "poison"], baseDamageMod: 1, descriptionKey: "element.light" },
  { elementType: "poison", name: "\u6BD2", strongAgainst: ["ice", "wind", "dark", "light"], weakAgainst: ["fire", "thunder", "blood"], baseDamageMod: 1, descriptionKey: "element.poison" },
  { elementType: "blood", name: "\u8840", strongAgainst: ["fire", "wind", "poison"], weakAgainst: ["ice", "dark", "light"], baseDamageMod: 1, descriptionKey: "element.blood" }
];
function createElementState() {
  const elementLevel = {
    fire: 1,
    ice: 1,
    thunder: 1,
    wind: 1,
    dark: 1,
    light: 1,
    poison: 1,
    blood: 1
  };
  const elementExp = {
    fire: 0,
    ice: 0,
    thunder: 0,
    wind: 0,
    dark: 0,
    light: 0,
    poison: 0,
    blood: 0
  };
  return { activeElement: "fire", elementLevel, elementExp };
}
function getElementDef(elementType) {
  return ELEMENT_DEFINITIONS.find((e) => e.elementType === elementType) ?? ELEMENT_DEFINITIONS[0];
}

// server/cloudfunctions/element/index.ts
var cloudFunction;
function getCloudFunction() {
  cloudFunction ??= new FakeElementCloudFunction();
  return cloudFunction;
}
async function main(event) {
  return dispatchCloudFunction(getCloudFunction(), event);
}
var FakeElementCloudFunction = class {
  elementStates = /* @__PURE__ */ new Map();
  info(request) {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    return {
      ok: true,
      data: {
        state,
        definitions: ELEMENT_DEFINITIONS
      }
    };
  }
  switchElement(request) {
    const roleId = request.meta.roleId;
    const state = this.ensureState(roleId);
    const previousElement = state.activeElement;
    const def = getElementDef(request.targetElement);
    if (!def) {
      return { ok: false, errorCode: "ERR_INVALID_ELEMENT", messageKey: "error.invalid_element" };
    }
    state.activeElement = request.targetElement;
    this.elementStates.set(roleId, state);
    return {
      ok: true,
      data: {
        previousElement,
        newElement: request.targetElement
      }
    };
  }
  ensureState(roleId) {
    if (!this.elementStates.has(roleId)) {
      this.elementStates.set(roleId, createElementState());
    }
    return this.elementStates.get(roleId);
  }
};
export {
  FakeElementCloudFunction,
  main
};
