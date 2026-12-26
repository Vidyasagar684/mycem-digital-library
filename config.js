/* MSR-MyCEM Digital Library Firebase web configuration.
   Browser Firebase config is public by design; access is protected by Firebase rules.
   Never add service-account keys or private credentials to this file.
*/
window.MYCEM_CONFIG = {
  firebase: {
    apiKey: "AIzaSyC6K2HvhjvO1FZYCTkrL9Dvo2bwWlntkdc",
    authDomain: "msr-mycem-digital-library.firebaseapp.com",
    projectId: "msr-mycem-digital-library",
    storageBucket: "msr-mycem-digital-library.firebasestorage.app",
    messagingSenderId: "98291660576",
    appId: "1:98291660576:web:5cf4e09fd911ca1b5d8945",
    measurementId: "G-JW3Z1JLCM3"
  },
  analyticsMeasurementId: "G-JW3Z1JLCM3",
  bookRecommendationUrl: "https://forms.gle/12xXN7p4H1TmcKK18",
  questionPapersFolderUrl: "https://drive.google.com/drive/folders/12HtKFy_1EmrbPveJWIYhRc18LzCkMN3F?usp=sharing",
  googleSheet: { newArrivalsCsv: "https://docs.google.com/spreadsheets/d/1wAI7l61cH2SsnE3eaGLIkasNKKfSdiSHtSZk6q15XQM/gviz/tq?tqx=out:csv&gid=0", id: "1wAI7l61cH2SsnE3eaGLIkasNKKfSdiSHtSZk6q15XQM", gid: "0", newspaperClippingsCsv: "https://docs.google.com/spreadsheets/d/13qgoF9AIcB3Oa6JDYwehscGT_G0yg04cy0goHQ0jyzg/gviz/tq?tqx=out:csv&gid=0" },
  administrators: ["Librarian@mycem.edu.in", "mycemlibrary80@gmail.com"],
  library: {
    timings: "Monday to Saturday, 9:00 AM – 5:00 PM",
    contact: "Librarian@mycem.edu.in",
    totalBooks: 10633,
    newArrivals: { volumes: 32, copies: 32, department: "General Section" },
    departments: [
      "Computer Science and Engineering",
      "Electronics and Communication Engineering",
      "Mechanical Engineering",
      "Civil Engineering",
      "Electrical and Electronics Engineering",
      "Information Science and Engineering"
    ]
  }
};
