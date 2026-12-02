(function () {
  "use strict";

  var state = { status: "pending" };
  var list = document.getElementById("list");
  var msg = document.getElementById("msg");
  var tabs = document.querySelectorAll("[data-status]");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function setMessage(text) { msg.textContent = text; }

  function act(id, action, buttons) {
    buttons.forEach(function (b) { b.disabled = true; });
    fetch("/api/admin/comments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      body: JSON.stringify({ id: id, action: action })
    }).then(function (res) {
      if (!res.ok) throw new Error("save");
      setMessage("Saved.");
      load();
    }).catch(function () {
      setMessage("That did not save. Try again.");
      buttons.forEach(function (b) { b.disabled = false; });
    });
  }

  function row(c) {
    var li = el("li", "row");
    var when = new Date(c.created_at * 1000).toLocaleString();
    li.appendChild(el("p", "row-meta", c.song_id + " · " + c.name + " · " + when + " · " + c.status));
    li.appendChild(el("p", "row-body", c.body));

    var actions = el("div", "actions");
    var buttons = [];
    // Show only the actions that change the comment's current status.
    [["approve", "Approve", "approved"], ["hide", "Hide", "hidden"], ["delete", "Delete", null]].forEach(function (a) {
      if (a[2] && a[2] === c.status) return;
      var b = el("button", "action" + (a[0] === "delete" ? " action-delete" : ""), a[1]);
      b.type = "button";
      buttons.push(b);
      b.addEventListener("click", function () {
        if (a[0] === "delete" && !window.confirm("Delete this comment for good? This cannot be undone.")) return;
        act(c.id, a[0], buttons);
      });
      actions.appendChild(b);
    });
    li.appendChild(actions);
    return li;
  }

  function load() {
    setMessage("Loading…");
    fetch("/api/admin/comments?status=" + encodeURIComponent(state.status), {
      credentials: "same-origin",
      cache: "no-store"
    }).then(function (res) {
      if (res.status === 401 || res.status === 403) throw { signedOut: true };
      if (!res.ok) throw new Error("load");
      return res.json();
    }).then(function (out) {
      list.textContent = "";
      setMessage(out.comments.length ? "" : "Nothing here.");
      out.comments.forEach(function (c) { list.appendChild(row(c)); });
    }).catch(function (err) {
      list.textContent = "";
      setMessage(err && err.signedOut
        ? "You are not signed in. Reload this page to sign in with your email code."
        : "Comments could not load. Reload the page to try again.");
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      state.status = tab.getAttribute("data-status");
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", String(t === tab)); });
      load();
    });
  });

  load();
})();
