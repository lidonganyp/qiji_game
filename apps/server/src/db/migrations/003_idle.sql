-- 横屏挂机版只复用 users，物品、进度、社交、交易均与旧版存档隔离。
-- profile 只存榜单允许公开的字段。test 在首次创建时确定，之后不能切回正式区。
CREATE TABLE idle_accounts (
  user_id INTEGER PRIMARY KEY REFERENCES users(id),
  state TEXT NOT NULL,
  profile TEXT NOT NULL,
  seen INTEGER NOT NULL,
  test INTEGER NOT NULL CHECK(test IN (0,1)),
  wins INTEGER NOT NULL DEFAULT 0,
  notice TEXT,
  day INTEGER,
  runs TEXT
);

CREATE TABLE idle_friends (
  sender INTEGER NOT NULL REFERENCES idle_accounts(user_id),
  receiver INTEGER NOT NULL REFERENCES idle_accounts(user_id),
  accepted INTEGER NOT NULL DEFAULT 0,
  CHECK(sender <> receiver)
);
CREATE UNIQUE INDEX idle_pair ON idle_friends(min(sender,receiver),max(sender,receiver));
CREATE INDEX idle_sender ON idle_friends(sender);
CREATE INDEX idle_receiver ON idle_friends(receiver);

CREATE TABLE idle_guilds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  test INTEGER NOT NULL,
  UNIQUE(test,name)
);
CREATE TABLE idle_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL REFERENCES idle_accounts(user_id),
  guild_id INTEGER NOT NULL REFERENCES idle_guilds(id)
);
CREATE INDEX idle_guild_members ON idle_members(guild_id);

CREATE TABLE idle_chat (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender INTEGER NOT NULL REFERENCES idle_accounts(user_id),
  recipient INTEGER REFERENCES idle_accounts(user_id),
  guild_id INTEGER REFERENCES idle_guilds(id) ON DELETE CASCADE,
  test INTEGER NOT NULL,
  channel TEXT NOT NULL CHECK(channel IN ('world','guild','dm')),
  text TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX idle_channel ON idle_chat(test,channel,id);

CREATE TABLE idle_invites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sender INTEGER NOT NULL REFERENCES idle_accounts(user_id),
  receiver INTEGER NOT NULL REFERENCES idle_accounts(user_id),
  boss INTEGER NOT NULL,
  accepted INTEGER NOT NULL DEFAULT 0,
  expires INTEGER NOT NULL,
  CHECK(sender <> receiver),
  UNIQUE(sender,receiver,boss)
);
CREATE INDEX idle_expiry ON idle_invites(expires);
CREATE INDEX idle_invited ON idle_invites(receiver);
CREATE UNIQUE INDEX idle_single_team ON idle_invites(receiver) WHERE accepted=1;

-- 在售物品从卖家背包移入订单，撤单或成交与订单删除在同一事务中。
CREATE TABLE idle_market (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  seller INTEGER NOT NULL REFERENCES idle_accounts(user_id),
  item TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price>0),
  currency TEXT NOT NULL CHECK(currency IN ('gold','dia'))
);
CREATE INDEX idle_seller ON idle_market(seller);

CREATE TABLE idle_receipts (
  user_id INTEGER NOT NULL REFERENCES idle_accounts(user_id),
  request_id TEXT NOT NULL,
  command TEXT NOT NULL,
  result TEXT NOT NULL,
  PRIMARY KEY(user_id,request_id)
);
