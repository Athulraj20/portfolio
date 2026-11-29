import { certificateEntries, safeUrl } from "./content.js";

const byId = id => document.getElementById(id);
const home = byId("home");
const caseView = byId("case");
const node = (tag, text = "", className = "") => {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
};
const link = (text, href, className) => {
  const element = node("a", text, className);
  element.href = href;
  return element;
};
const routeFor = project => "#case-" + project.slug;
const setLink = (id, url) => {
  const element = byId(id);
  element.hidden = !url;
  if (url) element.href = url;
};

function addPicture(parent, project, thumbnail = false) {
  const src = safeUrl(project.image, true);
  if (!src) return;
  const figure = node("figure", "", thumbnail ? "thumb" : "");
  const img = node("img");
  img.alt = thumbnail ? "" : project.caption || project.title + " preview";
  img.src = src;
  figure.append(img);
  if (!thumbnail && project.caption) figure.append(node("figcaption", project.caption));
  parent.append(figure);
}

function renderCase(project, following) {
  const title = node("h1", project.title);
  title.tabIndex = -1;
  const heading = node("div", "", "case-head");
  heading.append(node("span", [project.category, project.status === "upcoming" ? "Upcoming" : ""].filter(Boolean).join(" · "), "meta"),
    title, node("p", project.question || project.summary));
  const grid = node("div", "", "case-grid");
  const body = node("div");
  if (project.status === "published" && project.finding) body.append(node("h2", "Finding"), node("p", project.finding));
  addPicture(body, project);
  if (project.approach) body.append(node("h2", project.status === "upcoming" ? "Planned approach" : "Approach"), node("p", project.approach));
  if (project.note) body.append(node("h2", project.status === "upcoming" ? "Project notes" : "Interpreting the result"), node("p", project.note));
  const facts = node("aside", "", "facts");
  const list = node("dl");
  for (const [label, value] of [["Tools", project.tools], ["Data", project.data]]) {
    if (value) list.append(node("dt", label), node("dd", value));
  }
  facts.append(list);
  const url = safeUrl(project.url);
  if (url) facts.append(link(url.startsWith("https://github.com/") ? "View project on GitHub ↗" : "View external project ↗", url, "read"));
  grid.append(body);
  if (list.childElementCount || url) grid.append(facts);
  caseView.replaceChildren(link("← Portfolio projects", "#projects", "back"), heading, grid);
  if (following) caseView.append(link("Next project · " + following.title + " →", routeFor(following), "next"));
  window.scrollTo(0, 0);
  title.focus({preventScroll:true});
}

function renderPortfolio({profile, experience, projects}) {
  for (const id of ["headline", "intro", "location", "name"]) byId(id).textContent = profile[id] || "";
  byId("contact-name").textContent = "Contact " + profile.name.split(" ")[0];
  for (const id of ["skills", "education"]) {
    byId(id).replaceChildren(...(profile[id] || "").split("\n").filter(Boolean).map(line => node("p", line)));
  }
  const certificates = certificateEntries(profile.certificates).filter(entry => entry.title && entry.url);
  const certificateList = byId("certificate-list");
  for (const certificate of certificates) {
    const item = node("li");
    item.append(link(certificate.title, certificate.url));
    certificateList.append(item);
  }
  byId("certificates").hidden = certificates.length === 0;
  setLink("cv", safeUrl(profile.cv, true));
  setLink("github", safeUrl(profile.github));
  setLink("linkedin", safeUrl(profile.linkedin));
  setLink("email", profile.email ? "mailto:" + encodeURIComponent(profile.email).replace("%40", "@") : "");
  for (const job of experience) {
    const row = node("div", "", "job");
    const details = node("div");
    details.append(node("h3", job.role), node("p", job.company));
    row.append(node("small", job.dates), details);
    byId("jobs").append(row);
  }
  for (const project of projects) {
    if (project.status === "upcoming" || project.placement === "highlight") {
      const article = node("article", "", "highlight");
      const title = node("h3");
      title.append(link(project.title, routeFor(project)));
      article.append(title, node("p", project.summary || project.question));
      byId(project.status === "upcoming" ? "planned" : "highlights").append(article);
    } else if (project.placement === "report") {
      const card = link("", routeFor(project), "card");
      addPicture(card, project, true);
      card.append(node("p", project.category, "meta"), node("h3", project.title), node("p", project.summary || project.question));
      byId("reports").append(card);
    } else {
      const item = node("li");
      item.append(link(project.title, routeFor(project)));
      byId("other").append(item);
    }
  }
  byId("upcoming").hidden = !byId("planned").childElementCount;
  byId("more").hidden = !byId("other").childElementCount;
  byId("contact").hidden = false;
  byId("loading").hidden = true;

  function route() {
    const hash = location.hash.slice(1);
    const index = projects.findIndex(project => routeFor(project) === location.hash);
    home.hidden = index !== -1;
    caseView.hidden = index === -1;
    document.title = (index === -1 ? profile.headline : projects[index].title) + " | " + profile.name;
    if (index !== -1) {
      renderCase(projects[index], projects.length > 1 ? projects[(index + 1) % projects.length] : undefined);
    } else if (!hash || hash === "home") {
      window.scrollTo(0, 0);
    } else if (byId(hash)) {
      byId(hash).scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }
  window.addEventListener("hashchange", route);
  route();
}

try {
  const response = await fetch("./content.json", {cache:"no-cache"});
  if (!response.ok) throw new Error("Content unavailable");
  renderPortfolio(await response.json());
} catch {
  byId("loading").textContent = "The portfolio could not load. Open it through GitHub Pages or a local web server.";
}
