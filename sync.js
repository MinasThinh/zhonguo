// Đồng bộ bằng Firebase. Dán cấu hình của bạn vào đây:
const config = {
  apiKey: "AIzaSyAldQyet-320R6AP3enE7U9lRoAV6FRq2c",
  authDomain: "zhonguo-91cee.firebaseapp.com",
  projectId: "zhonguo-91cee",
  appId: "1:789802214912:web:70e02522f3b8151f731ae5"
};

const V = "https://www.gstatic.com/firebasejs/12.0.0/firebase-";
const box = document.querySelector("#acc");

async function init() {
  if (!config.apiKey) { box.textContent = "Chưa cấu hình đồng bộ, đang lưu trên máy này."; return; }
  const [A, U, F] = await Promise.all(["app", "auth", "firestore"].map(n => import(V + n + ".js")));
  const app = A.initializeApp(config), auth = U.getAuth(app);
  const db = F.initializeFirestore(app, { localCache: F.persistentLocalCache() });
  let ref = null, ready = false, stop = null, timer = null;

  const push = () => {
    clearTimeout(timer); timer = null;
    F.setDoc(ref, { words, wrong }).catch(() => box.querySelector("span").textContent = "Lưu lên mạng bị lỗi.");
  };
  window.cloudSave = () => { if (ready) { clearTimeout(timer); timer = setTimeout(push, 800); } };
  document.addEventListener("visibilitychange", () => { if (document.hidden && timer) push(); });

  const show = (text, label, action) => {
    box.innerHTML = "<span></span> <button></button>";
    box.querySelector("span").textContent = text;
    const b = box.querySelector("button");
    b.textContent = label; b.onclick = action;
  };
  const redraw = () => {
    if (q) return; // đang học thì không vẽ lại
    const typing = document.querySelector("#t")?.value || "";
    home();
    document.querySelector("#t").value = typing;
  };

  U.onAuthStateChanged(auth, user => {
    stop?.(); ready = false; clearTimeout(timer); timer = null;
    if (!user) {
      show("Đăng nhập để lưu và đồng bộ.", "Đăng nhập Google",
        () => U.signInWithPopup(auth, new U.GoogleAuthProvider()).catch(e => alert("Không đăng nhập được: " + e.code)));
      return;
    }
    show("Đang đồng bộ: " + user.email, "Đăng xuất", () => { if (timer) push(); U.signOut(auth); });
    ref = F.doc(db, "users", user.uid);
    stop = F.onSnapshot(ref, snap => {
      if (snap.metadata.hasPendingWrites) return;
      if (!snap.exists() && snap.metadata.fromCache) return; // chờ máy chủ trả lời
      const owner = localStorage.getItem("sotu_uid");
      const cloud = snap.data() || { words: [], wrong: [] };
      // Lần đầu đăng nhập trên máy này: gộp từ đã có sẵn trên máy
      const mergeLocal = !ready && !owner;
      if (mergeLocal) {
        const have = new Set(cloud.words.map(w => w.h));
        words = [...cloud.words, ...words.filter(w => !have.has(w.h))];
        wrong = [...new Set([...cloud.wrong, ...wrong])];
      } else { words = cloud.words; wrong = cloud.wrong; }
      ready = true;
      localStorage.setItem("sotu_uid", user.uid);
      try { localStorage.setItem("sotu", JSON.stringify({ words, wrong })); } catch (e) {}
      if (mergeLocal) window.cloudSave(); // chỉ ghi ngược lên mạng khi vừa gộp
      redraw();
    }, () => box.querySelector("span").textContent = "Không đọc được dữ liệu. Kiểm tra Firestore Rules.");
  });
}
init().catch(() => box.textContent = "Không tải được Firebase, đang lưu trên máy này.");
