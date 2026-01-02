import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAGzoS5Ef_bOhXlUUkfin3AwYxwKPXkwkA",
  authDomain: "life-tutorial-8c030.firebaseapp.com",
  projectId: "life-tutorial-8c030",
  storageBucket: "life-tutorial-8c030.firebasestorage.app",
  messagingSenderId: "299245378756",
  appId: "1:299245378756:web:160d49efc5209925083d91",
  measurementId: "G-NM2YVQN619"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
