(function () {
  "use strict";

  const ACCOUNTS_KEY = "studyhub_accounts_v1";
  const SESSION_KEY = "studyhub_current_account";
  const APP_STATE_KEY = "studyhub_v1";
  const PROFILE_IMAGE_PREFIX = "studyhub_profile_image_";

  function readJson(storage, key, fallback) {
    try {
      const value = storage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function getAccount() {
    const session = readJson(sessionStorage, SESSION_KEY, null);
    const accounts = readJson(localStorage, ACCOUNTS_KEY, []);
    if (!Array.isArray(accounts)) return session || null;
    return accounts.find((account) => account.email === session?.email) || accounts[0] || session;
  }

  function initials(name) {
    return (name || "Student").trim().charAt(0).toUpperCase() || "S";
  }

  function profileImageKey(account) {
    return `${PROFILE_IMAGE_PREFIX}${account.email || "guest"}`;
  }

  function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value == null ? "" : String(value);
    return div.innerHTML;
  }

  function updateAccount(updatedAccount) {
    const accounts = readJson(localStorage, ACCOUNTS_KEY, []);
    if (!Array.isArray(accounts)) return;
    const updated = accounts.map((account) => account.email === updatedAccount.email ? updatedAccount : account);
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(updated));
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: updatedAccount.email, name: updatedAccount.name }));
  }

  function renderProfile(account) {
    const current = account || { name: "Student", email: "student@example.com" };
    const initial = initials(current.name);
    const name = current.name || "Student";
    const savedImage = localStorage.getItem(profileImageKey(current));
    document.querySelectorAll("#profileInitial, #profilePanelInitial").forEach((element) => {
      element.textContent = initial;
      element.classList.toggle("has-image", Boolean(savedImage));
      element.style.backgroundImage = savedImage ? `url("${savedImage}")` : "";
    });
    document.getElementById("profileName").textContent = name;
    document.getElementById("profilePanelName").textContent = name;
    document.getElementById("profileEmail").textContent = current.email || "student@example.com";

    const fields = ["name", "email", "university", "course", "semester"];
    const completed = fields.filter((field) => current[field] && String(current[field]).trim()).length;
    const progress = Math.round((completed / fields.length) * 100);
    document.getElementById("profileProgressValue").textContent = `${progress}%`;
    document.getElementById("profileProgressBar").style.width = `${progress}%`;

    const appState = readJson(localStorage, APP_STATE_KEY, {});
    const stats = {
      notes: Array.isArray(appState.notes) ? appState.notes.length : 0,
      tasks: Array.isArray(appState.tasks) ? appState.tasks.filter((task) => task.done).length : 0,
      cards: Array.isArray(appState.reviews) ? appState.reviews.length : 0,
    };
    document.getElementById("profileStats").innerHTML = `
      <div class="profile-stat"><strong>${stats.notes}</strong><span>Notes</span></div>
      <div class="profile-stat"><strong>${stats.tasks}</strong><span>Tasks done</span></div>
      <div class="profile-stat"><strong>${stats.cards}</strong><span>Reviews</span></div>`;
  }

  function closeProfile() {
    const panel = document.getElementById("profilePanel");
    const trigger = document.getElementById("profileTrigger");
    panel.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
  }

  function openEditModal(account) {
    const existing = document.getElementById("profileEditOverlay");
    if (existing) existing.remove();
    const modal = document.createElement("div");
    modal.id = "profileEditOverlay";
    modal.className = "profile-edit-overlay";
    modal.innerHTML = `
      <section class="profile-edit-modal" role="dialog" aria-modal="true" aria-labelledby="profileEditTitle">
        <div class="profile-edit-heading"><div><p class="eyebrow">Your details</p><h2 id="profileEditTitle">Edit profile</h2></div><button type="button" class="profile-close" aria-label="Close edit profile">×</button></div>
        <form class="profile-edit-form" id="profileEditForm">
          <label>Full name<input id="editProfileName" type="text" value="${escapeHtml(account.name || "")}" required></label>
          <label>University<input id="editProfileUniversity" type="text" value="${escapeHtml(account.university || "")}"></label>
          <label>Course / branch<input id="editProfileCourse" type="text" value="${escapeHtml(account.course || "")}"></label>
          <label>Semester<input id="editProfileSemester" type="text" value="${escapeHtml(account.semester || "")}"></label>
          <p class="profile-edit-message" id="profileEditMessage" role="status"></p>
          <div class="profile-edit-actions"><button type="button" class="btn btn-ghost profile-cancel">Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div>
        </form>
      </section>`;
    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.addEventListener("click", (event) => { if (event.target === modal) close(); });
    modal.querySelector(".profile-close").addEventListener("click", close);
    modal.querySelector(".profile-cancel").addEventListener("click", close);
    modal.querySelector("#profileEditForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const name = modal.querySelector("#editProfileName").value.trim();
      if (!name) {
        modal.querySelector("#profileEditMessage").textContent = "Please enter your name.";
        return;
      }
      const updated = {
        ...account,
        name,
        university: modal.querySelector("#editProfileUniversity").value.trim(),
        course: modal.querySelector("#editProfileCourse").value.trim(),
        semester: modal.querySelector("#editProfileSemester").value.trim(),
      };
      updateAccount(updated);
      renderProfile(updated);
      close();
    });
    modal.querySelector("#editProfileName").focus();
  }

  function setup() {
    const trigger = document.getElementById("profileTrigger");
    const panel = document.getElementById("profilePanel");
    const account = getAccount();
    renderProfile(account);

    trigger.addEventListener("click", () => {
      const willOpen = panel.hidden;
      panel.hidden = !willOpen;
      trigger.setAttribute("aria-expanded", String(willOpen));
    });
    document.getElementById("editProfileBtn").addEventListener("click", () => {
      closeProfile();
      openEditModal(getAccount() || { name: "Student", email: "student@example.com" });
    });
    document.getElementById("logoutBtn").addEventListener("click", () => {
      sessionStorage.removeItem(SESSION_KEY);
      window.location.href = "start.html";
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest("#profileMenu")) closeProfile();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeProfile();
        document.getElementById("profileEditOverlay")?.remove();
      }
    });
  }

  setup();
})();
