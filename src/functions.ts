import { 
  getDatabase, 
  ref, 
  set, 
  get, 
  onValue, 
  remove 
} from "firebase/database";
import { 
  getFirestore, 
  doc, 
  getDoc,
  getDocFromServer,
  collection,
  getDocs,
  deleteDoc,
  setDoc,
  query,
  orderBy
} from "firebase/firestore";
import app, { db as firestoreDb, rtdb as realtimeDb, auth } from "./firebase";
import { initialData } from "./data";

function containsCorruptedFrenchText(value: string) {
    return /\p{L}\?\p{L}/u.test(value);
}

function getDefaultCollectionDocuments(collectionName: string) {
    switch (collectionName) {
        case "skills":
            return initialData.skills.map((skill, order) => ({
                id: `skill_${order}`,
                ...skill,
                order
            }));
        case "experiences":
            return initialData.experiencesPro.map((experience) => ({
                id: `exp_${experience.id}`,
                role: experience.poste,
                company: experience.entreprise,
                date: experience.periode,
                description: experience.description,
                order: experience.id
            }));
        case "portfolio_projects":
            return [
                ...initialData.projects.map((project, order) => ({
                    id: `web_${project.id}`,
                    name: project.title,
                    desc: project.description,
                    category: "Web & Interactif",
                    order
                })),
                ...initialData.videoProjects.map((project, index) => ({
                    id: `video_${project.id}`,
                    name: project.title,
                    desc: project.description,
                    category: "Vidéo & Animation",
                    order: index + 100
                })),
                ...initialData.graphicProjects.map((project, index) => ({
                    id: `graphic_${project.id}`,
                    name: project.title,
                    desc: project.description,
                    category: "Design Graphique",
                    order: index + 200
                }))
            ];
        case "faqs":
            return initialData.faqs;
        case "testimonials":
            return initialData.testimonials;
        default:
            return [];
    }
}

function restoreCorruptedDocumentText(collectionName: string, documentData: any, defaultsById: Map<string, any>) {
    const defaults = defaultsById.get(documentData.id);
    if (!defaults) return documentData;

    const identityFields: Record<string, string> = {
        skills: "name",
        experiences: "role",
        portfolio_projects: "name",
        faqs: "q",
        testimonials: "name"
    };
    const identityField = identityFields[collectionName];
    if (
        identityField &&
        typeof documentData[identityField] === "string" &&
        !containsCorruptedFrenchText(documentData[identityField]) &&
        documentData[identityField] !== defaults[identityField]
    ) {
        return documentData;
    }

    const textFields: Record<string, string[]> = {
        skills: ["name", "category"],
        experiences: ["role", "company", "date", "description"],
        portfolio_projects: ["name", "desc", "category"],
        faqs: ["q", "a"],
        testimonials: ["name", "role", "content"]
    };

    const repaired = { ...documentData };
    for (const field of textFields[collectionName] || []) {
        if (
            typeof repaired[field] === "string" &&
            containsCorruptedFrenchText(repaired[field]) &&
            typeof defaults[field] === "string"
        ) {
            repaired[field] = defaults[field];
        }
    }

    if (collectionName === "skills" && typeof defaults.level === "number" && typeof repaired.level !== "number") {
        repaired.level = defaults.level;
    }

    return repaired;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Helper for IP encoding
export function encodeIP(ip: string) {
    return (ip || 'guest_client').replace(/[\.\:\#\$\[\]\/]/g, '_');
}

// In-memory cached IP
let cachedIP: string | null = null;

// Helper for getting user IP with multi-provider fallback and persistent client ID
export async function getUserIP(): Promise<string> {
    if (cachedIP) return cachedIP;

    // Check localStorage cache first
    try {
        const stored = localStorage.getItem('user_cached_ip');
        if (stored) {
            cachedIP = stored;
            return stored;
        }
    } catch {
        // localStorage not available
    }

    const fetchWithTimeout = async (url: string, timeout = 2500): Promise<string | null> => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        try {
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(timeoutId);
            if (!res.ok) return null;
            const data = await res.json();
            return data.ip || null;
        } catch {
            clearTimeout(timeoutId);
            return null;
        }
    };

    try {
        // Try fast IP services in sequence
        const ip = await fetchWithTimeout('https://api.ipify.org?format=json') ||
                   await fetchWithTimeout('https://api64.ipify.org?format=json');

        if (ip) {
            cachedIP = ip;
            try {
                localStorage.setItem('user_cached_ip', ip);
            } catch {}
            return ip;
        }
    } catch {}

    // Fallback: Generate or retrieve persistent visitor client identifier
    try {
        let fallbackId = localStorage.getItem('client_visitor_id');
        if (!fallbackId) {
            fallbackId = 'visitor_' + Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
            localStorage.setItem('client_visitor_id', fallbackId);
        }
        cachedIP = fallbackId;
        return fallbackId;
    } catch {
        const tempId = 'temp_visitor_' + Math.random().toString(36).substring(2, 10);
        cachedIP = tempId;
        return tempId;
    }
}

// Store visitor IP and increment count
export async function storeVisitorIP(appFirebase = app) {
    const db = realtimeDb;
    const ip = await getUserIP();
    if (!ip) return;
    const encodedIP = encodeIP(ip);
    const ipRef = ref(db, 'visitors/' + encodedIP);
    get(ipRef).then(s => {
        if (!s.exists()) {
            set(ipRef, {
                visited: true
            });
            incrementVisitor(db);
        }
    });
}

// Increment global visitor count
export function incrementVisitor(db = realtimeDb) {
    const visitorRef = ref(db, 'visitor');
    get(visitorRef).then(s => {
        let c = s.exists() ? s.val() : 0;
        c++;
        set(visitorRef, c);
    });
}

// Listen for visitor count changes
export function listenForVisitor(appFirebaseOrCallback?: any, callback?: (c: number) => void) {
    let appFirebase = app;
    let cb = callback;
    
    if (typeof appFirebaseOrCallback === 'function') {
        cb = appFirebaseOrCallback;
    } else if (appFirebaseOrCallback) {
        appFirebase = appFirebaseOrCallback;
    }

    const db = realtimeDb;
    const visitorRef = ref(db, 'visitor');
    const unsubscribe = onValue(visitorRef, s => {
        const c = s.exists() ? s.val() : 0;
        
        // Update DOM directly as requested
        const el = document.getElementById('visitor');
        if (el) el.textContent = c;
        
        // Also call callback for React state if provided
        if (cb) cb(c);
    });
    return unsubscribe;
}

// Helper to get the original numeric ID for RTDB compatibility
function getRTDBProjectId(projectId: string): string {
    const match = String(projectId).match(/_(\d+)$/);
    if (match) {
        return match[1];
    }
    return String(projectId);
}

// Fetch likes for projects
export async function fetchLikesForProjects(projects: any[], onUpdate?: () => void) {
    const db = realtimeDb;
    const userIp = await getUserIP();
    if (!userIp) return;
    const encodedIP = encodeIP(userIp);
    
    for (let project of projects) {
        const rtdbId = getRTDBProjectId(project.id);
        const likesRef = ref(db, `likes/${rtdbId}`);
        onValue(likesRef, s => {
            if (s.exists()) {
                const likesData = s.val();
                project.likedByUser = !!likesData[encodedIP];
                project.likes = Object.keys(likesData).length;
            } else {
                project.likedByUser = false;
                project.likes = 0;
            }
            if (onUpdate) onUpdate();
        });
    }
}

// Toggle like for a project
export async function toggleLike(project: any, onUpdate?: () => void) {
    const db = realtimeDb;
    let userIp = await getUserIP();
    if (!userIp) return;
    const encodedIP = encodeIP(userIp);
    const rtdbId = getRTDBProjectId(project.id);
    const likeRef = ref(db, `likes/${rtdbId}/${encodedIP}`);
    
    const hasLiked = await hasUserLiked(project.id, encodedIP);
    if (hasLiked) {
        await remove(likeRef);
        project.likedByUser = false;
    } else {
        await set(likeRef, true);
        project.likedByUser = true;
    }
    
    // Update likes count
    const projectLikesRef = ref(db, `likes/${rtdbId}`);
    onValue(projectLikesRef, s => {
        if (s.exists()) {
            const likesData = s.val();
            project.likes = Object.keys(likesData).length;
        } else {
            project.likes = 0;
        }
        if (onUpdate) onUpdate();
    }, { onlyOnce: true });
}

// Check if user has liked a project
export async function hasUserLiked(projectId: string, userIp: string) {
    const db = realtimeDb;
    const encodedIP = encodeIP(userIp);
    const rtdbId = getRTDBProjectId(projectId);
    const projectLikesRef = ref(db, `likes/${rtdbId}/${encodedIP}`);
    return new Promise<boolean>(resolve => {
        onValue(projectLikesRef, s => {
            resolve(s.exists());
        }, { onlyOnce: true });
    });
}

// Get likes from local storage (legacy/fallback)
export function getLocalStorageLikes(projects: any[]) {
    projects.forEach(project => {
        const rtdbId = getRTDBProjectId(project.id);
        const liked = localStorage.getItem(`likedProject-${rtdbId}`);
        project.likedByUser = liked === 'true';
    });
}

// Fetch general settings from Firestore
export async function getGeneralSettings() {
    const path = "settings/general";
    try {
        const docRef = doc(firestoreDb, "settings", "general");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const settings = { ...docSnap.data() };
            for (const field of ["coverTitle", "coverSubtitle"]) {
                if (
                    typeof settings[field] === "string" &&
                    containsCorruptedFrenchText(settings[field])
                ) {
                    settings[field] = initialData.settings[field];
                }
            }
            return settings;
        } else {
            return {
                coverTitle: initialData.settings.coverTitle || "ANDI ARMIS",
                coverSubtitle: initialData.settings.coverSubtitle || "Développeur Full-Stack & Graphiste 3D"
            };
        }
    } catch (error: any) {
        if (error?.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.GET, path);
        }
        console.warn("Firestore offline or connecting, using fallback general settings:", error?.message || error);
        return {
            coverTitle: initialData.settings.coverTitle || "ANDI ARMIS",
            coverSubtitle: initialData.settings.coverSubtitle || "Développeur Full-Stack & Graphiste 3D"
        };
    }
}

// Fetch about settings from Firestore
export async function getAboutSettings() {
    const path = "settings/about";
    try {
        const docRef = doc(firestoreDb, "settings", "about");
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const settings = docSnap.data();
            if (typeof settings.description === "string" && !containsCorruptedFrenchText(settings.description)) {
                return settings;
            }

            console.warn("Firestore about description is missing or contains corrupted text; using fallback.");
            return {
                description: initialData.settings.aboutDescription
            };
        } else {
            return {
                description: initialData.settings.aboutDescription
            };
        }
    } catch (error: any) {
        if (error?.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.GET, path);
        }
        console.warn("Firestore offline or connecting, using fallback about settings:", error?.message || error);
        return {
            description: initialData.settings.aboutDescription
        };
    }
}

// Update general settings in Firestore
export async function updateGeneralSettings(data: any) {
    const path = "settings/general";
    try {
        const docRef = doc(firestoreDb, "settings", "general");
        await setDoc(docRef, data, { merge: true });
        return true;
    } catch (error: any) {
        if (error?.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.WRITE, path);
        }
        console.warn("Error updating general settings:", error?.message || error);
        return false;
    }
}

// Update about settings in Firestore
export async function updateAboutSettings(data: any) {
    const path = "settings/about";
    try {
        const docRef = doc(firestoreDb, "settings", "about");
        await setDoc(docRef, data, { merge: true });
        return true;
    } catch (error: any) {
        if (error?.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.WRITE, path);
        }
        console.warn("Error updating about settings:", error?.message || error);
        return false;
    }
}

// Test connection to Firestore
export async function testConnection() {
    const path = 'test/connection';
    try {
        const docRef = doc(firestoreDb, 'test', 'connection');
        await getDoc(docRef);
        console.log("Firestore connection test successful.");
        return true;
    } catch (error: any) {
        if (error?.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.GET, path);
        }
        console.warn("Firestore connection check (standby / offline mode):", error?.message || error);
        return false;
    }
}
// Helper to automatically merge duplicate projects (portfolio_projects)
export async function autoMergeProjects(projects: any[]) {
    const normalizedGroups: Record<string, any[]> = {};
    
    // Group projects by name (case-insensitive, trimmed)
    for (const project of projects) {
        const name = (project.name || '').trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (!normalizedGroups[key]) {
            normalizedGroups[key] = [];
        }
        normalizedGroups[key].push(project);
    }
    
    const mergedProjects: any[] = [];
    
    for (const key of Object.keys(normalizedGroups)) {
        const group = normalizedGroups[key];
        if (group.length === 1) {
            mergedProjects.push(group[0]);
            continue;
        }
        
        // We have duplicates! Let's sort them to select the primary
        group.sort((a, b) => {
            const aIsRef = a.id.startsWith('web_') || a.id.startsWith('video_') || a.id.startsWith('graphic_');
            const bIsRef = b.id.startsWith('web_') || b.id.startsWith('video_') || b.id.startsWith('graphic_');
            if (aIsRef && !bIsRef) return -1;
            if (!aIsRef && bIsRef) return 1;
            return (a.order || 0) - (b.order || 0);
        });
        
        const primary = { ...group[0] };
        let updated = false;
        
        // Merge fields from other duplicates into the primary if they are missing/empty in primary
        for (let i = 1; i < group.length; i++) {
            const secondary = group[i];
            
            const fieldsToMerge = ['desc', 'category', 'link', 'image'];
            for (const field of fieldsToMerge) {
                if (!primary[field] && secondary[field]) {
                    primary[field] = secondary[field];
                    updated = true;
                }
            }
            
            // Delete the duplicate document from the database
            try {
                await deleteDocument('portfolio_projects', secondary.id);
                console.log(`Auto-merged: Deleted duplicate project document ${secondary.id} (${secondary.name})`);
            } catch (err) {
                console.error(`Failed to delete duplicate project document ${secondary.id}:`, err);
            }
        }
        
        // If we updated any fields on primary, save it back to Firestore
        if (updated) {
            try {
                const { id, ...saveData } = primary;
                await saveDocument('portfolio_projects', id, saveData);
                console.log(`Auto-merged: Updated primary project document ${primary.id} with merged fields`);
            } catch (err) {
                console.error(`Failed to update primary project document ${primary.id}:`, err);
            }
        }
        
        mergedProjects.push(primary);
    }
    
    // Sort final projects by order
    return mergedProjects.sort((a, b) => (a.order || 0) - (b.order || 0));
}

// Additional helper functions for the app
export async function getCollection(collectionName: string) {
    const path = collectionName;
    try {
        const q = collection(firestoreDb, collectionName);
        const querySnapshot = await getDocs(q);
        const defaultsById = new Map<string, any>(
            getDefaultCollectionDocuments(collectionName).map(defaultDocument => [defaultDocument.id, defaultDocument] as [string, any])
        );
        const data = querySnapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .map(documentData => restoreCorruptedDocumentText(collectionName, documentData, defaultsById));
        
        if (collectionName === 'portfolio_projects') {
            return await autoMergeProjects(data);
        }
        
        return data.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
    } catch (error: any) {
        if (error.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.GET, path);
        }
        console.error(`Error fetching collection ${collectionName}:`, error);
        return [];
    }
}

export async function saveDocument(collectionName: string, id: string, data: any) {
    const path = `${collectionName}/${id}`;
    try {
        const docRef = doc(firestoreDb, collectionName, id);
        await setDoc(docRef, data, { merge: true });
        return true;
    } catch (error: any) {
        if (error.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.WRITE, path);
        }
        console.error(`Error saving document ${id} in ${collectionName}:`, error);
        return false;
    }
}

export async function deleteDocument(collectionName: string, id: string) {
    const path = `${collectionName}/${id}`;
    try {
        const docRef = doc(firestoreDb, collectionName, id);
        await deleteDoc(docRef);
        return true;
    } catch (error: any) {
        if (error.code === 'permission-denied') {
            handleFirestoreError(error, OperationType.DELETE, path);
        }
        console.error(`Error deleting document ${id} in ${collectionName}:`, error);
        return false;
    }
}

export async function migrateDataToFirebase() {
    try {
        console.log("Starting data migration to Firebase...");

        // 1. Settings
        await updateGeneralSettings({ 
            coverTitle: initialData.settings.coverTitle, 
            coverSubtitle: initialData.settings.coverSubtitle 
        });
        await updateAboutSettings({ 
            description: initialData.settings.aboutDescription 
        });

        // 2. Experiences
        for (const exp of initialData.experiencesPro) {
            const id = `exp_${exp.id}`;
            await saveDocument('experiences', id, {
                role: exp.poste,
                company: exp.entreprise,
                date: exp.periode,
                description: exp.description,
                order: exp.id
            });
        }

        // 3. Skills
        for (let i = 0; i < initialData.skills.length; i++) {
            const s = initialData.skills[i];
            const id = `skill_${i}`;
            await saveDocument('skills', id, {
                name: s.name,
                level: s.level,
                category: s.category,
                order: i
            });
        }

        // 4. Projects
        const projectsToSync = [
            ...initialData.projects.map((p, i) => ({ id: `web_${p.id}`, name: p.title, desc: p.description, category: "Web & Interactif", link: p.link, image: p.image, order: i })),
            ...initialData.videoProjects.map((p, i) => ({ id: `video_${p.id}`, name: p.title, desc: p.description, category: "Vidéo & Animation", link: p.source, image: p.thumbnail, order: i + 100 })),
            ...initialData.graphicProjects.map((p, i) => ({ id: `graphic_${p.id}`, name: p.title, desc: p.description, category: "Design Graphique", link: p.image, image: p.image, order: i + 200 }))
        ];
        for (const p of projectsToSync) {
            const { id, ...data } = p;
            await saveDocument('portfolio_projects', id, data);
        }

        // 5. FAQs
        for (const faq of initialData.faqs) {
            const { id, ...data } = faq;
            await saveDocument('faqs', id, data);
        }

        // 6. Testimonials
        for (const test of initialData.testimonials) {
          const { id, ...data } = test;
          await saveDocument('testimonials', id, data);
        }

        console.log("Migration completed successfully.");
        return true;
    } catch (error) {
        console.error("Migration failed:", error);
        return false;
    }
}
