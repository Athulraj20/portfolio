import { contentErrors, placements, statuses } from "./content.js";

const byId = id => document.getElementById(id);
const status = byId("status");
const fields = byId("fields");
let data;
let session;
let dirty = false;
let active = "profile";

const profileFields = [
  ["name","Display name"], ["headline","Headline"], ["intro","Introduction","textarea"],
  ["location","Location"], ["email","Email","email"], ["linkedin","LinkedIn URL","url"],
  ["github","GitHub URL","url"], ["cv","CV URL or repository asset path"],
  ["skills","Skills, one paragraph per line","textarea"], ["education","Education, one item per line","textarea"],
  ["certificates","Certificates, one per line (title | HTTPS link)","textarea"],
];
const experienceFields = [["role","Role"],["company","Company"],["dates","Dates"]];
const projectFields = [
  ["title","Project title"],["slug","URL slug"],["status","Status",statuses],["placement","Homepage placement",placements],
  ["category","Category"],["tools","Tools"],["data","Data used"],["url","External project URL","url"],
  ["image","Report image URL or repository asset path"],["caption","Image caption"],
  ["summary","Homepage summary","textarea"],["question","Business question","textarea"],
  ["finding","Finding","textarea"],["approach","Approach","textarea"],["note","Interpretation or notes","textarea"],
];

function message(text) {
  status.textContent = text;
}

function changed() {
  if (!dirty) message("You have unpublished changes.");
  dirty = true;
}

window.addEventListener("beforeunload", event => {
  if (dirty) event.preventDefault();
});

function element(tag, text) {
  const result = document.createElement(tag);
  if (text) result.textContent = text;
  return result;
}

function button(text, handler, className = "secondary") {
  const result = element("button", text);
  result.type = "button";
  result.className = className;
  result.addEventListener("click", handler);
  return result;
}

function buildFields(schema, record) {
  const group = element("div");
  group.className = "fields";
  for (const [key, name, type] of schema) {
    const label = element("label", name);
    let input;
    if (type && typeof type === "object") {
      input = element("select");
      for (const [value, title] of Object.entries(type)) input.add(new Option(title, value));
    } else if (type === "textarea") {
      input = element("textarea");
      input.rows = 3;
      label.className = "wide";
    } else {
      input = element("input");
      input.type = type || "text";
    }
    input.value = record[key] || "";
    input.addEventListener("input", () => {
      record[key] = input.value;
      changed();
    });
    label.append(input);
    group.append(label);
  }
  return group;
}

function render() {
  const label = {profile:"Profile", experience:"Experience", projects:"Projects"}[active];
  fields.replaceChildren(element("h2", label));
  document.querySelectorAll("[data-tab]").forEach(tab => tab.setAttribute("aria-pressed", String(tab.dataset.tab === active)));
  if (active === "profile") {
    fields.append(buildFields(profileFields, data.profile));
    return;
  }
  const projects = active === "projects";
  const list = data[active];
  const noun = projects ? "project" : "role";
  const schema = projects ? projectFields : experienceFields;
  fields.append(button("Add " + noun, () => {
    const record = projects ? {status:"upcoming", placement:"other"} : {};
    list.push(record);
    changed();
    render();
    const added = fields.lastElementChild;
    added.open = true;
    added.querySelector("input").focus();
  }));
  list.forEach((record, index) => {
    const details = element("details");
    details.className = "admin-record";
    const title = record.title || record.role || "New " + noun;
    details.append(element("summary", projects ? title + " · " + statuses[record.status] : title));
    details.append(buildFields(schema, record));
    const controls = element("div");
    controls.className = "actions admin-tools";
    const move = direction => {
      const next = index + direction;
      [list[index], list[next]] = [list[next], list[index]];
      changed();
      render();
      fields.querySelectorAll("details")[next].open = true;
    };
    const up = button("Move up", () => move(-1));
    const down = button("Move down", () => move(1));
    up.disabled = index === 0;
    down.disabled = index === list.length - 1;
    controls.append(up, down, button("Remove " + noun, () => {
      if (!confirm("Remove " + title + " from this draft?")) return;
      list.splice(index, 1);
      changed();
      render();
    }, "secondary remove"));
    details.append(controls);
    fields.append(details);
  });
}

function encode(text) {
  const bytes = new TextEncoder().encode(text);
  return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(""));
}
function decode(text) {
  return new TextDecoder().decode(Uint8Array.from(atob(text), char => char.charCodeAt(0)));
}

async function github(path, token, options = {}) {
  const response = await fetch("https://api.github.com" + path, {
    ...options,
    redirect:"error",
    headers:{
      Accept:"application/vnd.github+json",
      Authorization:"Bearer " + token,
      "Content-Type":"application/json",
      "X-GitHub-Api-Version":"2022-11-28",
    },
  });
  if (!response.ok) {
    const hints = {
      401:"The GitHub token is invalid or expired.",
      403:"GitHub denied the request. Check token permissions and branch protections.",
      404:"GitHub could not find the repository, branch or content file. Check the repository and token scope.",
      409:"The GitHub file changed. Export your edits before reconnecting, then reapply them to the latest content.",
      422:"GitHub rejected the commit. Check branch rules and whether the file changed.",
    };
    throw new Error(hints[response.status] || "GitHub returned HTTP " + response.status + ".");
  }
  return response.json();
}

const form = byId("connect");
const connectButton = form.querySelector("button");
const publishButton = byId("publish");
const match = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
if (match) byId("repository").value = match[1] + "/" + (location.pathname.split("/")[1] === "admin.html" ? location.hostname : location.pathname.split("/")[1]);

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (dirty && !confirm("Connecting loads the GitHub copy. Replace your current unpublished changes?")) return;
  const tokenField = byId("token");
  const token = tokenField.value.trim();
  tokenField.value = "";
  const branch = byId("branch").value.trim();
  const repo = byId("repository").value.trim();
  if (!/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/.test(repo) || !branch || !token) {
    message("Enter a repository, branch and token.");
    return;
  }
  const repoPath = "/repos/" + repo.split("/").map(encodeURIComponent).join("/");
  const endpoint = repoPath + "/contents/content.json";
  connectButton.disabled = true;
  try {
    const [account, repository, file] = await Promise.all([
      github("/user", token),
      github(repoPath, token),
      github(endpoint + "?ref=" + encodeURIComponent(branch), token),
    ]);
    if (!repository.permissions?.push) throw new Error("This GitHub account needs write access to the repository.");
    const remote = JSON.parse(decode(file.content));
    const errors = contentErrors(remote);
    if (errors.length) throw new Error(errors[0]);
    data = remote;
    dirty = false;
    session = {token, endpoint, branch, sha:file.sha};
    byId("account").textContent = "Connected as " + account.login + " · " + repo + " · " + branch;
    form.hidden = true;
    byId("connected").hidden = false;
    byId("editor").hidden = false;
    render();
    message("GitHub connected. Edit your content and select Publish changes to commit it.");
  } catch (error) {
    message(error.message);
  } finally {
    connectButton.disabled = false;
  }
});

publishButton.addEventListener("click", async () => {
  if (!session) return;
  if (!dirty) return message("There are no changes to publish.");
  const errors = contentErrors(data);
  if (errors.length) return message(errors.join(" "));
  const serialized = JSON.stringify(data, null, 2) + "\n";
  publishButton.disabled = true;
  byId("disconnect").disabled = true;
  byId("editor").inert = true;
  try {
    const result = await github(session.endpoint, session.token, {
      method:"PUT",
      body:JSON.stringify({
        branch:session.branch,
        sha:session.sha,
        message:"Update portfolio content",
        content:encode(serialized),
      }),
    });
    session.sha = result.content.sha;
    dirty = false;
    message("Saved to GitHub. Your Pages site will update after GitHub finishes deploying.");
  } catch (error) {
    message(error.message);
  } finally {
    publishButton.disabled = false;
    byId("disconnect").disabled = false;
    byId("editor").inert = false;
  }
});

byId("disconnect").addEventListener("click", () => {
  session = undefined;
  form.hidden = false;
  byId("connected").hidden = true;
  message(dirty ? "Disconnected. You can download your unpublished changes." : "Disconnected from GitHub.");
});
document.querySelectorAll("[data-tab]").forEach(tab => tab.addEventListener("click", () => {
  active = tab.dataset.tab;
  render();
}));
byId("export").addEventListener("click", () => {
  const errors = contentErrors(data);
  if (errors.length) return message(errors.join(" "));
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + "\n"], {type:"application/json"}));
  const download = element("a");
  download.href = url;
  download.download = "content.json";
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

try {
  const response = await fetch("./content.json", {cache:"no-cache"});
  if (!response.ok) throw new Error();
  data = await response.json();
  render();
  byId("editor").hidden = false;
  message("Connect to GitHub to publish, or edit and download a copy of the content.");
} catch {
  message("Content could not load. Open the editor through GitHub Pages or a local web server.");
} finally {
  connectButton.disabled = false;
}
