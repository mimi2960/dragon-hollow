// Where the game data lives (next to this page). Progress is saved in this browser.
window.GAME_PACK_URL = "index.zip";
(function () {
  var S = window.dhSave = { state: "loading", data: "", where: "", error: "" };
  var KEY = "dragon-hollow-save";
  var ref = null, accountOk = false, pending = null, busy = false;
  function local() { try { return window.localStorage; } catch (e) { return null; } }
  function late(p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(undefined); }, ms); })]); }
  async function doc() {
    if (ref) return ref;
    if (!window.claude || !window.claude.use) return null;
    var db = await window.claude.use("db");
    var user = await window.claude.use("user");
    if (!db || !user) return null;
    var id = await user.id();
    if (!id) return null;
    ref = db.doc("data/users/" + id + "/dragonhollow");
    return ref;
  }
  (async function () {
    try {
      var r = await late(doc(), 15000);
      if (r) {
        var snap = await late(r.get(), 10000);
        if (snap) {
          accountOk = true;
          S.where = "account";
          if (snap.exists) S.data = (snap.data() || {}).json || "";
        }
      }
    } catch (e) { S.error = String(e); }
    if (!accountOk) {
      var ls = local();
      try { if (ls) { S.data = ls.getItem(KEY) || ""; S.where = "browser"; } } catch (e) {}
    }
    S.state = "ready";
    flush();
  })();
  async function flush() {
    if (busy || pending === null || S.state !== "ready") return;
    busy = true;
    var j = pending; pending = null;
    try { if (accountOk) await (await doc()).set({ json: j, at: Date.now() }); } catch (e) { S.error = String(e); }
    busy = false;
    if (pending !== null) flush();
  }
  S.save = function (json) {
    var ls = local();
    try { if (ls) ls.setItem(KEY, json); } catch (e) {}
    pending = json;
    flush();
  };
})();
(function () {
  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    if (/(^|\/)index\.zip(\?|$)/.test(url)) return realFetch(window.GAME_PACK_URL, init);
    return realFetch(input, init);
  };
})();
