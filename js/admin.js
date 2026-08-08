/* -----------------------------
   1. FIREBASE INITIALIZATION
----------------------------- */
// Paste your Firebase Config from the Firebase Console here:
    const firebaseConfig = {
    apiKey: "AIzaSyBLOA46VQExRSgl-tznSFxADpmtQBp1Y1Q",
    authDomain: "aj-portfolio-1e48b.firebaseapp.com",
    projectId: "aj-portfolio-1e48b",
    storageBucket: "aj-portfolio-1e48b.firebasestorage.app",
    messagingSenderId: "347903974201",
    appId: "G-EDYD9QHQZW"
    };

// Initialize Firebase App & Services
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();

/* -----------------------------
   2. STATE VARIABLES
----------------------------- */
let editingType = null;
let editingId = null;

/* -----------------------------
   3. AUTHENTICATION
----------------------------- */

// Handles email/password sign-in
function handleLogin(event) {
  if (event) event.preventDefault();

  const email = document.getElementById("admin-email").value;
  const password = document.getElementById("admin-password").value;
  const errorEl = document.getElementById("gate-error");

  auth.signInWithEmailAndPassword(email, password)
    .then(() => {
      console.log("Logged in successfully!");
      if (errorEl) errorEl.textContent = ""; 
    })
    .catch((error) => {
      if (errorEl) errorEl.textContent = "Login failed: " + error.message;
    });
}

// Handles user sign-out
function logout() {
  auth.signOut().then(() => {
    console.log("Signed out successfully.");
  });
}

// Auth State Observer (Handles displaying panel vs login gate)
auth.onAuthStateChanged((user) => {
  const gateEl = document.getElementById("gate");
  const panelEl = document.getElementById("panel");

  if (user) {
    if (gateEl) gateEl.style.display = "none";
    if (panelEl) panelEl.style.display = "block";
    
    // Start listening to live database updates
    listenToProjects();
    listenToWork();
  } else {
    if (gateEl) gateEl.style.display = "block";
    if (panelEl) panelEl.style.display = "none";
  }
});

/* -----------------------------
   4. WORK (FIRESTORE)
----------------------------- */

function getWorkFormData() {
  return {
    tag: document.getElementById("work-tag").value,
    category: document.getElementById("work-category").value.trim(),
    title: document.getElementById("work-title").value.trim(),
    description: document.getElementById("work-description").value.trim(),
    detail: document.getElementById("work-detail").value.trim(),
    date: document.getElementById("work-date").value.trim()
  };
}

async function saveWork(event) {
  event.preventDefault();
  const data = getWorkFormData();

  if (!data.category || !data.title || !data.description) {
    alert("Category, title and description are required.");
    return;
  }

  try {
    if (editingType === "work" && editingId) {
      await db.collection("work").doc(editingId).set(data, { merge: true });
      alert("Work updated successfully!");
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection("work").add(data);
      alert("Work added successfully!");
    }

    resetEditing();
    document.getElementById("work-form").reset();
  } catch (error) {
    console.error("Error saving work:", error);
    alert("Error saving work: " + error.message);
  }
}

async function editWork(id) {
  try {
    const doc = await db.collection("work").doc(id).get();
    if (!doc.exists) return alert("Work entry not found!");

    const item = doc.data();
    editingType = "work";
    editingId = id;

    document.getElementById("work-tag").value = item.tag || "built";
    document.getElementById("work-category").value = item.category || "";
    document.getElementById("work-title").value = item.title || "";
    document.getElementById("work-description").value = item.description || "";
    document.getElementById("work-detail").value = item.detail || "";
    document.getElementById("work-date").value = item.date || "";

    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    console.error("Error editing work:", error);
  }
}

async function deleteWork(id) {
  if (!confirm("Delete this work entry?")) return;
  try {
    await db.collection("work").doc(id).delete();
  } catch (error) {
    console.error("Error deleting work:", error);
  }
}

function listenToWork() {
  db.collection("work")
    .orderBy("createdAt", "desc")
    .onSnapshot((snapshot) => {
      const countEl = document.getElementById("work-count");
      if (countEl) countEl.textContent = snapshot.size;
    });
}

/* -----------------------------
   5. PROJECTS (FIRESTORE)
----------------------------- */

function getProjectFormData() {
  const tags = document
    .getElementById("project-tags")
    .value
    .split(",")
    .map(tag => tag.trim())
    .filter(Boolean);

  return {
    projectType: document.getElementById("project-type").value,
    category: document.getElementById("project-category").value.trim(),
    title: document.getElementById("project-title").value.trim(),
    description: document.getElementById("project-description").value.trim(),
    detail: document.getElementById("project-detail").value.trim(),
    url: document.getElementById("project-url").value.trim(),
    tags: tags,
    status: document.getElementById("project-status").value
  };
}

async function saveProject(event) {
  event.preventDefault();
  const data = getProjectFormData();

  if (!data.category || !data.title || !data.description) {
    alert("Category, project name and description are required.");
    return;
  }

  try {
    if (editingType === "project" && editingId) {
      await db.collection("projects").doc(editingId).set(data, { merge: true });
      alert("Project updated successfully!");
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection("projects").add(data);
      alert("Project added successfully!");
    }

    resetEditing();
    document.getElementById("project-form").reset();
  } catch (error) {
    console.error("Error saving project:", error);
    alert("Error saving project: " + error.message);
  }
}

async function editProject(id) {
  try {
    const doc = await db.collection("projects").doc(id).get();
    if (!doc.exists) return alert("Project not found!");

    const item = doc.data();
    editingType = "project";
    editingId = id;

    document.getElementById("project-type").value = item.projectType || "website";
    document.getElementById("project-category").value = item.category || "";
    document.getElementById("project-title").value = item.title || "";
    document.getElementById("project-description").value = item.description || "";
    document.getElementById("project-detail").value = item.detail || "";
    document.getElementById("project-url").value = item.url || "";
    document.getElementById("project-tags").value = Array.isArray(item.tags) ? item.tags.join(", ") : "";
    document.getElementById("project-status").value = item.status || "Active";

    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    console.error("Error loading project for edit:", error);
  }
}

async function deleteProject(id) {
  if (!confirm("Delete this project?")) return;
  try {
    await db.collection("projects").doc(id).delete();
  } catch (error) {
    console.error("Error deleting project:", error);
  }
}

function listenToProjects() {
  db.collection("projects")
    .orderBy("createdAt", "desc")
    .onSnapshot((snapshot) => {
      const container = document.getElementById("projects-list");
      if (container) container.innerHTML = "";

      snapshot.forEach((doc) => {
        const item = doc.data();
        const id = doc.id;

        const projectCard = document.createElement("div");
        projectCard.className = "project-card";
        projectCard.innerHTML = `
          <h3>${item.title} (${item.category})</h3>
          <p>${item.description}</p>
          <button onclick="editProject('${id}')">Edit</button>
          <button onclick="deleteProject('${id}')">Delete</button>
        `;
        if (container) container.appendChild(projectCard);
      });

      const countEl = document.getElementById("project-count");
      if (countEl) countEl.textContent = snapshot.size;
    });
}

/* -----------------------------
   6. UTILITIES & EDIT STATE
----------------------------- */

function resetEditing() {
  editingType = null;
  editingId = null;
}

/* -----------------------------
   7. EVENT LISTENERS
----------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  // Login Handlers
  const loginBtn = document.getElementById("login-button");
  if (loginBtn) loginBtn.addEventListener("click", handleLogin);

  const pwdInput = document.getElementById("admin-password");
  if (pwdInput) {
    pwdInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") handleLogin(event);
    });
  }

  // Logout Handler
  const logoutBtn = document.getElementById("logout-button");
  if (logoutBtn) logoutBtn.addEventListener("click", logout);

  // Form Submissions
  const workForm = document.getElementById("work-form");
  if (workForm) workForm.addEventListener("submit", saveWork);

  const projectForm = document.getElementById("project-form");
  if (projectForm) projectForm.addEventListener("submit", saveProject);
});