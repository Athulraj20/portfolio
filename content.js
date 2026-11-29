export const statuses = {
  published: "Published",
  upcoming: "Upcoming",
};

export const placements = {
  report: "Selected reports",
  highlight: "Project highlights",
  other: "More analytics projects",
};

// Public URLs can be HTTPS links or same-site relative asset paths.
export function safeUrl(value, allowRelative = false) {
  if (/^https:\/\//i.test(value || "")) {
    try {
      const url = new URL(value);
      return url.username || url.password ? "" : url.href;
    } catch {
      return "";
    }
  }
  if (allowRelative && /^(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+$/i.test(value || "") && !value.includes("..")) {
    return value;
  }
  return "";
}

export function certificateEntries(value) {
  return (value || "").split("\n").filter(line => line.trim()).map(line => {
    const [title = "", url = ""] = line.split("|");
    return {title:title.trim(), url:safeUrl(url.trim())};
  });
}

export function contentErrors(data) {
  const errors = [];
  if (!data?.profile || !Array.isArray(data.experience) || !Array.isArray(data.projects)) {
    return ["Content must include a profile, experience list and project list."];
  }
  const { profile, projects, experience } = data;
  if (certificateEntries(profile.certificates).some(entry => !entry.title || !entry.url)) {
    errors.push("Enter each certificate as a title followed by a vertical bar and an HTTPS link.");
  }
  for (const key of ["name", "headline", "intro"]) {
    if (!profile[key]?.trim()) errors.push("Profile requires " + key + ".");
  }
  for (const key of ["linkedin", "github", "cv"]) {
    if (profile[key] && !safeUrl(profile[key], key === "cv")) errors.push("Check the " + key + " link.");
  }
  if (profile.email && !/^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(profile.email)) errors.push("Enter a valid contact email.");
  if (experience.some(job => !job.role?.trim() || !job.company?.trim())) errors.push("Each experience entry requires a role and company.");
  const ids = new Set();
  for (const project of projects) {
    const label = project.title?.trim() || "Untitled project";
    if (!project.title?.trim()) errors.push("Each project requires a title.");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug || "") || ids.has(project.slug)) {
      errors.push(label + " requires a unique URL slug with lowercase letters, numbers and hyphens.");
    }
    ids.add(project.slug);
    if (!Object.hasOwn(statuses, project.status) || !Object.hasOwn(placements, project.placement)) errors.push("Check status and placement for " + label + ".");
    if (project.url && !safeUrl(project.url)) errors.push("Use an HTTPS project link for " + label + ".");
    if (project.image && !safeUrl(project.image, true)) errors.push("Use an HTTPS image link or an asset path for " + label + ".");
  }
  return errors;
}
