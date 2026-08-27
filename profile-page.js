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
    if (!Array.isArray(accounts)) return session || { name: "Student", email: "student@example.com" };
    return accounts.find((account) => account.email === session?.email) || accounts[0] || { name: "Student", email: "student@example.com" };
  }

  function initials(name) {
    return (name || "Student").trim().charAt(0).toUpperCase() || "S";
  }

  function imageKey(account) {
    return `${PROFILE_IMAGE_PREFIX}${account.email || "guest"}`;
  }

  function setAvatar(account) {
    const avatar = document.getElementById("pageAvatar");
    const savedImage = localStorage.getItem(imageKey(account));
    avatar.textContent = initials(account.name);
    avatar.classList.toggle("has-image", Boolean(savedImage));
    avatar.style.backgroundImage = savedImage ? `url("${savedImage}")` : "";
    document.getElementById("removeAvatar").hidden = !savedImage;
  }

  function render(account) {
    const name = account.name || "Student";
    document.getElementById("pageName").textContent = name;
    document.getElementById("pageEmail").textContent = account.email || "student@example.com";
    document.getElementById("pageNameInput").value = account.name || "";
    document.getElementById("pageEmailInput").value = account.email || "";
    document.getElementById("pageUniversityInput").value = account.university || "";
    document.getElementById("pageCourseInput").value = account.course || "";
    document.getElementById("pageSemesterInput").value = account.semester || "";
    setAvatar(account);

    const profileFields = ["name", "email", "university", "course", "semester"];
    const progress = Math.round(profileFields.filter((field) => account[field] && String(account[field]).trim()).length / profileFields.length * 100);
    document.getElementById("pageProgressValue").textContent = `${progress}%`;
    document.getElementById("pageProgressBar").style.width = `${progress}%`;
    document.getElementById("progressCaption").textContent = progress === 100 ? "Your profile is complete and ready for focused study." : "Add your remaining details to personalize your workspace.";

    const state = readJson(localStorage, APP_STATE_KEY, {});
    const metrics = [
      [Array.isArray(state.notes) ? state.notes.length : 0, "Notes"],
      [Array.isArray(state.tasks) ? state.tasks.filter((task) => task.done).length : 0, "Tasks done"],
      [Array.isArray(state.reviews) ? state.reviews.length : 0, "Reviews"],
    ];
    document.getElementById("pageMetrics").innerHTML = metrics.map(([value, label]) => `<div class="metric"><strong>${value}</strong><span>${label}</span></div>`).join("");
  }

  function saveAccount(account) {
    const accounts = readJson(localStorage, ACCOUNTS_KEY, []);
    if (!Array.isArray(accounts)) return;
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts.map((item) => item.email === account.email ? account : item)));
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: account.email, name: account.name }));
  }

  const account = getAccount();
  render(account);

  document.getElementById("profilePageForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("pageNameInput").value.trim();
    const message = document.getElementById("profilePageMessage");
    if (!name) {
      message.textContent = "Please enter your name.";
      return;
    }
    const updated = {
      ...account,
      name,
      university: document.getElementById("pageUniversityInput").value.trim(),
      course: document.getElementById("pageCourseInput").value.trim(),
      semester: document.getElementById("pageSemesterInput").value.trim(),
    };
    saveAccount(updated);
    Object.assign(account, updated);
    render(account);
    message.textContent = "Profile saved successfully.";
    setTimeout(() => { message.textContent = ""; }, 2200);
  });

  document.getElementById("avatarInput").addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      localStorage.setItem(imageKey(account), reader.result);
      setAvatar(account);
    });
    reader.readAsDataURL(file);
  });

  document.getElementById("removeAvatar").addEventListener("click", () => {
    localStorage.removeItem(imageKey(account));
    setAvatar(account);
  });

  document.getElementById("pageLogout").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = "start.html";
  });
})();
