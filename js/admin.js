import { db, auth } from "./firebase.js";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  collection,
  getDocs,
  doc,
  deleteDoc,
  setDoc,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

/* ==========================================================================
   1. DOM ELEMENTS (ALWAYS AT THE VERY TOP)
   ========================================================================== */
const loginView = document.getElementById("login-view");
const dashboardView = document.getElementById("dashboard-view");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");
const errorMsg = document.getElementById("error-msg");
const logoutBtn = document.getElementById("logout-btn");

const adminProjectsList = document.getElementById("admin-projects-list");
const projectForm = document.getElementById("project-form");
const projectIdInput = document.getElementById("project-id");
const formHeading = document.getElementById("form-heading");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");

const titleInput = document.getElementById("title");
const categoryInput = document.getElementById("category");
const descriptionInput = document.getElementById("description");
const imageInput = document.getElementById("image");
const galleryInput = document.getElementById("gallery"); // <--- Gallery input
const websiteInput = document.getElementById("website");
const githubInput = document.getElementById("github");

let currentProjects = [];

/* ==========================================================================
   2. AUTH LISTENERS (LOGIN & LOGOUT)
   ========================================================================== */
onAuthStateChanged(auth, (user) => {
  if (user) {
    loginView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    loadAdminProjects();
  } else {
    loginView.classList.remove("hidden");
    dashboardView.classList.add("hidden");
  }
});

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = loginEmail.value.trim();
    const password = loginPassword.value;
    try {
      errorMsg.style.display = "none";
      await signInWithEmailAndPassword(auth, email, password);
      loginForm.reset();
    } catch (err) {
      errorMsg.style.display = "block";
      errorMsg.textContent = "Error: " + err.message;
    }
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    if (confirm("Are you sure you want to log out?")) {
      await signOut(auth);
    }
  });
}

/* ==========================================================================
   3. LOAD PROJECTS FROM FIRESTORE
   ========================================================================== */
async function loadAdminProjects() {
  if (!adminProjectsList) return;
  adminProjectsList.innerHTML = `<div class="admin-project-item"><p>Loading projects...</p></div>`;

  try {
    const projectsRef = collection(db, "projects");
    let snapshot;

    try {
      const q = query(projectsRef, orderBy("createdAt", "desc"));
      snapshot = await getDocs(q);
    } catch (orderError) {
      snapshot = await getDocs(projectsRef);
    }

    if (snapshot.empty) {
      adminProjectsList.innerHTML = `<div class="admin-project-item"><p style="color: #8c94a4;">No existing projects found.</p></div>`;
      currentProjects = [];
      return;
    }

    currentProjects = [];
    adminProjectsList.innerHTML = "";

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const id = docSnap.id;
      currentProjects.push({ id, ...data });

      const item = document.createElement("div");
      item.className = "admin-project-item";
      item.innerHTML = `
        <div class="admin-project-info">
          <h3>${escapeHTML(data.title || "Untitled")}</h3>
          <p>Category: ${escapeHTML(data.category || "Uncategorized")} | ID: <code>${id}</code></p>
        </div>
        <div class="action-btns">
          <button class="btn-sm edit-btn" data-id="${id}">Edit</button>
          <button class="btn-sm delete-btn delete" data-id="${id}">Delete</button>
        </div>
      `;
      adminProjectsList.appendChild(item);
    });

    attachActionListeners();
  } catch (error) {
    adminProjectsList.innerHTML = `<div class="admin-project-item"><p style="color: #ef4444;">Error: ${escapeHTML(error.message)}</p></div>`;
  }
}

function attachActionListeners() {
  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", () => populateFormForEdit(btn.dataset.id));
  });

  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => deleteProject(btn.dataset.id));
  });
}

/* ==========================================================================
   4. FORM HELPERS (EDIT & RESET)
   ========================================================================== */
function populateFormForEdit(docId) {
  const project = currentProjects.find((p) => p.id === docId);
  if (!project) return;

  if (projectIdInput) projectIdInput.value = docId;
  if (titleInput) titleInput.value = project.title || "";
  if (categoryInput) categoryInput.value = project.category || "";
  if (descriptionInput) descriptionInput.value = project.description || "";
  if (imageInput) imageInput.value = project.image || "";
  if (websiteInput) websiteInput.value = project.website || "";
  if (githubInput) githubInput.value = project.github || "";

  if (galleryInput) {
    if (Array.isArray(project.gallery) && project.gallery.length > 0) {
      galleryInput.value = project.gallery.join(", ");
    } else if (typeof project.gallery === "string") {
      galleryInput.value = project.gallery;
    } else {
      galleryInput.value = "";
    }
  }

  if (formHeading) formHeading.textContent = "Edit Project";
  if (submitBtn) submitBtn.textContent = "Update Project";
  if (cancelBtn) cancelBtn.style.display = "inline-block";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  if (projectForm) projectForm.reset();
  if (projectIdInput) projectIdInput.value = "";
  if (formHeading) formHeading.textContent = "Add New Project";
  if (submitBtn) submitBtn.textContent = "Add Project";
  if (cancelBtn) cancelBtn.style.display = "none";
}

if (cancelBtn) cancelBtn.addEventListener("click", resetForm);


/* ==========================================================================
   👇 5. PUT YOUR FORM SUBMISSION CODE RIGHT HERE 👇
   ========================================================================== */
if (projectForm) {
  projectForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const editId = projectIdInput ? projectIdInput.value.trim() : "";
    
    // Parse gallery input into an array
    const galleryRaw = galleryInput ? galleryInput.value.trim() : "";
    const galleryArray = galleryRaw 
      ? galleryRaw.split(",").map(item => item.trim()).filter(item => item.length > 0)
      : [];

    const projectData = {
      title: titleInput ? titleInput.value.trim() : "",
      category: categoryInput ? categoryInput.value.trim() : "",
      description: descriptionInput ? descriptionInput.value.trim() : "",
      image: imageInput ? imageInput.value.trim() : "",
      gallery: galleryArray,
      website: websiteInput ? websiteInput.value.trim() : "",
      github: githubInput ? githubInput.value.trim() : "",
      updatedAt: new Date().toISOString(),
    };

    try {
      if (submitBtn) submitBtn.disabled = true;

      if (editId) {
        await setDoc(doc(db, "projects", editId), projectData, { merge: true });
      } else {
        projectData.createdAt = new Date().toISOString();
        await setDoc(doc(collection(db, "projects")), projectData);
      }

      resetForm();
      loadAdminProjects();
    } catch (err) {
      console.error("Error saving project:", err);
      alert("Error saving: " + err.message);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}


/* ==========================================================================
   6. DELETE FUNCTION & UTILITIES (AT THE BOTTOM)
   ========================================================================== */
async function deleteProject(docId) {
  if (!confirm("Are you sure you want to delete this project?")) return;

  try {
    await deleteDoc(doc(db, "projects", docId));
    loadAdminProjects();
  } catch (err) {
    console.error("Error deleting project:", err);
    alert("Error deleting: " + err.message);
  }
}

function escapeHTML(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}