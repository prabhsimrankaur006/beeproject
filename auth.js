(function () {
  "use strict";

  const ACCOUNTS_KEY = "studyhub_accounts_v1";
  const LAST_EMAIL_KEY = "studyhub_last_email";
  const SIGNUP_DRAFT_KEY = "studyhub_signup_draft";
  const SESSION_KEY = "studyhub_current_account";

  function readJson(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function getAccounts() {
    const accounts = readJson(ACCOUNTS_KEY, []);
    return Array.isArray(accounts) ? accounts : [];
  }

  function saveAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  }

  function normalizeEmail(email) {
    return email.trim().toLowerCase();
  }

  function setMessage(element, message, type) {
    element.textContent = message;
    element.className = `auth-message ${type || ""}`.trim();
  }

  function addSavedEmailSuggestions() {
    const accounts = getAccounts();
    const lastEmail = localStorage.getItem(LAST_EMAIL_KEY);
    const emails = [...new Set([
      lastEmail,
      ...accounts.map((account) => account.email),
    ].filter(Boolean))];

    document.querySelectorAll("#savedEmails").forEach((list) => {
      list.innerHTML = emails
        .map((email) => `<option value="${email}"></option>`)
        .join("");
    });
  }

  function rememberDraft(form) {
    if (!form || !form.id) return;
    const draft = {};
    form.querySelectorAll("input").forEach((input) => {
      if (input.type !== "password" && input.type !== "checkbox" && input.id) {
        draft[input.id] = input.value;
      }
    });
    localStorage.setItem(SIGNUP_DRAFT_KEY, JSON.stringify(draft));
  }

  function restoreSignupDraft() {
    const draft = readJson(SIGNUP_DRAFT_KEY, {});
    Object.entries(draft).forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input && !input.value) input.value = value;
    });
  }

  function redirectWithMessage(url, message) {
    sessionStorage.setItem("studyhub_auth_message", message);
    window.location.href = url;
  }

  function showPendingMessage(element) {
    const message = sessionStorage.getItem("studyhub_auth_message");
    if (message) {
      setMessage(element, message, "info");
      sessionStorage.removeItem("studyhub_auth_message");
    }
  }

  function setupLogin() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    const emailInput = document.getElementById("loginEmail");
    const passwordInput = document.getElementById("loginPassword");
    const message = document.getElementById("loginMessage");
    const submit = document.getElementById("loginSubmit");

    function login(event) {
      if (event) event.preventDefault();
      const email = normalizeEmail(emailInput.value);
      const password = passwordInput.value;
      const account = getAccounts().find((item) => item.email === email);

      if (!email || !emailInput.checkValidity() || !password) {
        setMessage(message, "Enter a valid email and password to continue.", "error");
        return;
      }
      if (!account) {
        redirectWithMessage("signup.html", "That account does not exist. Create your StudyHub account to continue.");
        return;
      }
      if (account.password !== password) {
        setMessage(message, "That password is incorrect. Please try again.", "error");
        return;
      }

      localStorage.setItem(LAST_EMAIL_KEY, email);
      localStorage.removeItem(SIGNUP_DRAFT_KEY);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: account.email, name: account.name }));
      window.location.href = "index.html";
    }

    form.addEventListener("submit", login);
    submit.addEventListener("click", login);
    showPendingMessage(message);
  }

  function setupSignup() {
    const form = document.getElementById("signupForm");
    if (!form) return;

    const fields = {
      name: document.getElementById("signupName"),
      university: document.getElementById("signupUniversity"),
      course: document.getElementById("signupCourse"),
      semester: document.getElementById("signupSemester"),
      email: document.getElementById("signupEmail"),
      password: document.getElementById("signupPassword"),
      confirmPassword: document.getElementById("signupConfirmPassword"),
      terms: document.getElementById("signupTerms"),
    };
    const message = document.getElementById("signupMessage");
    const submit = document.getElementById("signupSubmit");

    form.querySelectorAll("input").forEach((input) => {
      input.addEventListener("input", () => rememberDraft(form));
    });

    function signup(event) {
      if (event) event.preventDefault();
      const email = normalizeEmail(fields.email.value);
      const accounts = getAccounts();

      if (!form.checkValidity()) {
        setMessage(message, "Please complete all fields and accept the terms.", "error");
        return;
      }
      if (fields.password.value.length < 8) {
        setMessage(message, "Use a password with at least 8 characters.", "error");
        return;
      }
      if (fields.password.value !== fields.confirmPassword.value) {
        setMessage(message, "Your passwords do not match.", "error");
        return;
      }
      if (accounts.some((account) => account.email === email)) {
        redirectWithMessage("login.html", "That account already exists. Please log in to continue.");
        return;
      }

      const account = {
        name: fields.name.value.trim(),
        university: fields.university.value.trim(),
        course: fields.course.value.trim(),
        semester: fields.semester.value.trim(),
        email,
        password: fields.password.value,
        createdAt: new Date().toISOString(),
      };
      saveAccounts([...accounts, account]);
      localStorage.setItem(LAST_EMAIL_KEY, email);
      localStorage.removeItem(SIGNUP_DRAFT_KEY);
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email: account.email, name: account.name }));
      window.location.href = "index.html";
    }

    form.addEventListener("submit", signup);
    submit.addEventListener("click", signup);
    restoreSignupDraft();
    showPendingMessage(message);
  }

  addSavedEmailSuggestions();
  setupLogin();
  setupSignup();
})();
