// ===== CJR Studio - firebase.js =====
// Project: d-viewing
// Login raha karega, DP apne aap aayegi, password reset,
// Community ke post, chat aur photo video rakhna

import { initializeApp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup,
  onAuthStateChanged, signOut, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, sendPasswordResetEmail,
  setPersistence, browserLocalPersistence }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, doc, setDoc, getDoc,
  getDocs, onSnapshot, query, where, orderBy, limit,
  serverTimestamp, updateDoc, deleteDoc, increment, arrayUnion,
  arrayRemove }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyBnTUHT9LCli08DoxOMuL4RDXAALf217Eo",
  authDomain: "d-viewing.firebaseapp.com",
  projectId: "d-viewing",
  storageBucket: "d-viewing.firebasestorage.app",
  messagingSenderId: "876728385649",
  appId: "1:876728385649:web:85709eb512b447b54d9bd0",
  measurementId: "G-V1H7J74XMN"
};

const ADMIN_EMAIL = "cjr62061@gmail.com";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
let currentUser = null;

// Login phone me jama rahega, baar baar nahi mangega
setPersistence(auth, browserLocalPersistence).catch(() => {});

function niceError(e){
  const m = {
    "auth/invalid-email": "Email sahi nahi hai",
    "auth/user-not-found": "Ye email registered nahi hai, naya account banao",
    "auth/wrong-password": "Password galat hai",
    "auth/invalid-credential": "Email ya password galat hai",
    "auth/email-already-in-use": "Ye email pehle se hai, login karo",
    "auth/weak-password": "Password kam se kam 6 akshar ka rakho",
    "auth/popup-closed-by-user": "Google wali khidki band ho gayi",
    "auth/popup-blocked": "Browser ne khidki rok di, phir dabao",
    "auth/unauthorized-domain": "Site ka pata Firebase me jodna padega",
    "auth/network-request-failed": "Internet nahi hai, phir koshish karo",
    "auth/too-many-requests": "Bahut baar koshish ki, thodi der ruko"
  };
  return m[e.code] || e.message;
}
const msg = t => { if (window.loginMsg) loginMsg(t); };

// ---------- Login ke tareeke ----------
window.loginGoogle = async () => {
  msg("Google khul raha hai...");
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch(e){ msg(niceError(e)); }
};
window.loginEmailPass = async () => {
  const email = document.getElementById("loginEmail").value.trim();
  const pass = document.getElementById("loginPass").value;
  if (!email || !pass) return msg("Email aur password dono likho");
  msg("Login ho raha hai...");
  try { await signInWithEmailAndPassword(auth, email, pass); }
  catch(e){ msg(niceError(e)); }
};
window.signupEmailPass = async () => {
  const nameEl = document.getElementById("loginName");
  const name = nameEl ? nameEl.value.trim() : "";
  const email = document.getElementById("loginEmail").value.trim();
  const pass = document.getElementById("loginPass").value;
  if (!email || !pass) return msg("Email aur password dono likho");
  msg("Account ban raha hai...");
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    if (name)
      await setDoc(doc(db, "users", cred.user.uid),
        { name }, { merge: true }).catch(() => {});
  } catch(e){ msg(niceError(e)); }
};

// ---------- Password bhool gaye ----------
window.resetPassword = async email => {
  msg("Email bhej raha hu...");
  try {
    await sendPasswordResetEmail(auth, email);
    msg("");
    alert("Password badalne ka link " + email + " par bhej diya hai.\n" +
          "Email kholo, link dabao, naya password banao.\n" +
          "Email na dikhe toh Spam wala hissa bhi dekh lena.");
  } catch(e){ msg(niceError(e)); }
};

window.logout = async () => {
  await signOut(auth).catch(() => {});
};

// ---------- Login hote hi DP naam apne aap ----------
onAuthStateChanged(auth, async user => {
  currentUser = user;
  if (!user){ if (window.exitApp) exitApp(); return; }
  msg("Tumhari jaankari aa rahi hai...");

  const refUser = doc(db, "users", user.uid);
  let snap = null;
  try { snap = await getDoc(refUser); } catch(e){}

  let profile;
  if (snap && snap.exists()){
    profile = snap.data();
    if (!profile.pic && user.photoURL) profile.pic = user.photoURL;
    if (!profile.name) profile.name = user.displayName || "Dost";
  } else {
    profile = {
      name: user.displayName || (user.email || "Dost").split("@")[0],
      email: user.email || "",
      pic: user.photoURL || "",
      bio: "",
      status: "active",
      createdAt: serverTimestamp()
    };
    try { await setDoc(refUser, profile); } catch(e){}
  }

  if (profile.status === "banned" || profile.status === "blocked"){
    msg(profile.status === "banned"
      ? "Tum ban ho, admin se baat karo"
      : "Tum block ho, admin se baat karo");
    await signOut(auth);
    return;
  }

  profile.email = user.email || profile.email || "";
  profile.isAdmin = profile.email === ADMIN_EMAIL;
  try {
    await setDoc(refUser, {
      email: profile.email,
      pic: profile.pic || "",
      name: profile.name || "",
      lastSeen: serverTimestamp()
    }, { merge: true });
  } catch(e){}

  msg("");
  if (window.enterApp) enterApp(user, profile);
});

// ---------- Profile save ----------
window.saveProfileToFirebase = async () => {
  if (!currentUser) return;
  try {
    await setDoc(doc(db, "users", currentUser.uid), {
      name: myProfile.name || "",
      pic: myProfile.pic || "",
      bio: myProfile.bio || "",
      lastSeen: serverTimestamp()
    }, { merge: true });
  } catch(e){}
};
window.getUserProfile = async uid => {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? { uid, ...snap.data() } : null;
};

// ---------- Photo, video, GLB rakhna ----------
window.uploadToStorage = async (file, folder) => {
  if (!currentUser) throw new Error("Pehle login karo");
  const safe = (file.name || "file").replace(/[^\w.\-]/g, "_");
  const path = folder + "/" + currentUser.uid + "/" +
               Date.now() + "_" + safe;
  const r = ref(storage, path);
  await uploadBytes(r, file);
  return await getDownloadURL(r);
};
window.uploadBlobToStorage = async (blob, name, folder) => {
  if (!currentUser) throw new Error("Pehle login karo");
  const path = folder + "/" + currentUser.uid + "/" +
               Date.now() + "_" + name;
  const r = ref(storage, path);
  await uploadBytes(r, blob);
  return await getDownloadURL(r);
};

// ---------- Community: post ----------
window.createPost = async data => {
  if (!currentUser) throw new Error("Pehle login karo");
  const refPost = await addDoc(collection(db, "posts"), {
    ...data,
    uid: currentUser.uid,
    name: myProfile.name || "Dost",
    pic: myProfile.pic || "",
    likes: [],
    likeCount: 0,
    commentCount: 0,
    time: serverTimestamp()
  });
  return refPost.id;
};
window.watchPosts = (category, cb) => {
  const base = collection(db, "posts");
  const q = category && category !== "All"
    ? query(base, where("category", "==", category),
            orderBy("time", "desc"), limit(40))
    : query(base, orderBy("time", "desc"), limit(40));
  return onSnapshot(q, snap => {
    const list = [];
    snap.forEach(d => {
      const p = d.data();
      list.push({ id: d.id, ...p,
        timeMs: p.time && p.time.toMillis ? p.time.toMillis() : Date.now() });
    });
    cb(list);
  }, () => cb([]));
};
window.watchMyPosts = cb => {
  if (!currentUser) return () => {};
  const q = query(collection(db, "posts"),
    where("uid", "==", currentUser.uid),
    orderBy("time", "desc"), limit(40));
  return onSnapshot(q, snap => {
    const list = [];
    snap.forEach(d => {
      const p = d.data();
      list.push({ id: d.id, ...p,
        timeMs: p.time && p.time.toMillis ? p.time.toMillis() : Date.now() });
    });
    cb(list);
  }, () => cb([]));
};
window.toggleLike = async (postId, liked) => {
  if (!currentUser) return;
  await updateDoc(doc(db, "posts", postId), {
    likes: liked ? arrayRemove(currentUser.uid)
                 : arrayUnion(currentUser.uid),
    likeCount: increment(liked ? -1 : 1)
  });
};
window.deletePost = async postId => {
  await deleteDoc(doc(db, "posts", postId));
};
window.reportPost = async (postId, why) => {
  await addDoc(collection(db, "reports"), {
    postId, why: why || "",
    by: currentUser ? currentUser.uid : "",
    byName: myProfile.name || "",
    time: serverTimestamp()
  });
};

// ---------- Community: comment ----------
window.addComment = async (postId, text) => {
  if (!currentUser) return;
  await addDoc(collection(db, "posts", postId, "comments"), {
    text,
    uid: currentUser.uid,
    name: myProfile.name || "Dost",
    pic: myProfile.pic || "",
    time: serverTimestamp()
  });
  await updateDoc(doc(db, "posts", postId),
    { commentCount: increment(1) }).catch(() => {});
};
window.watchComments = (postId, cb) => {
  const q = query(collection(db, "posts", postId, "comments"),
    orderBy("time"), limit(100));
  return onSnapshot(q, snap => {
    const list = [];
    snap.forEach(d => {
      const c = d.data();
      list.push({ id: d.id, ...c,
        timeMs: c.time && c.time.toMillis ? c.time.toMillis() : Date.now() });
    });
    cb(list);
  }, () => cb([]));
};

// ---------- Alag alag Community ----------
window.watchCommunities = cb => {
  const q = query(collection(db, "communities"),
    orderBy("memberCount", "desc"), limit(50));
  return onSnapshot(q, snap => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    cb(list);
  }, () => cb([]));
};
window.createCommunity = async (name, about, pic) => {
  if (!currentUser) throw new Error("Pehle login karo");
  const r = await addDoc(collection(db, "communities"), {
    name, about: about || "", pic: pic || "",
    owner: currentUser.uid,
    ownerName: myProfile.name || "Dost",
    members: [currentUser.uid],
    memberCount: 1,
    time: serverTimestamp()
  });
  return r.id;
};
window.joinCommunity = async (id, join) => {
  if (!currentUser) return;
  await updateDoc(doc(db, "communities", id), {
    members: join ? arrayUnion(currentUser.uid)
                  : arrayRemove(currentUser.uid),
    memberCount: increment(join ? 1 : -1)
  });
};

// ---------- Community ke andar chat ----------
window.sendCommunityMsg = async (communityId, text, imageUrl) => {
  if (!currentUser) return;
  await addDoc(collection(db, "communities", communityId, "messages"), {
    text: text || "",
    image: imageUrl || "",
    uid: currentUser.uid,
    name: myProfile.name || "Dost",
    pic: myProfile.pic || "",
    time: serverTimestamp()
  });
};
window.watchCommunityChat = (communityId, cb) => {
  const q = query(collection(db, "communities", communityId, "messages"),
    orderBy("time"), limit(120));
  return onSnapshot(q, snap => {
    const list = [];
    snap.forEach(d => {
      const m = d.data();
      list.push({ id: d.id, ...m,
        timeMs: m.time && m.time.toMillis ? m.time.toMillis() : Date.now() });
    });
    cb(list);
  }, () => cb([]));
};
window.deleteCommunityMsg = async (communityId, msgId) => {
  await deleteDoc(doc(db, "communities", communityId, "messages", msgId));
};

// ---------- Admin ke liye ----------
window.listReports = async () => {
  const q = query(collection(db, "reports"),
    orderBy("time", "desc"), limit(30));
  const snap = await getDocs(q);
  const list = [];
  snap.forEach(d => list.push({ id: d.id, ...d.data() }));
  return list;
};
window.setUserStatus = async (uid, status) => {
  await updateDoc(doc(db, "users", uid), { status });
};