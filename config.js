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
  googleSheet: { newArrivalsCsv: "", id: "1wAI7l61cH2SsnE3eaGLIkasNKKfSdiSHtSZk6q15XQM", gid: "0", newspaperClippingsCsv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRVC1CYyAwbHILZh5DzkWmzXG7SYJkUbCrAipDr8fReLTXufHJsvbA6AF-qD-7z8qKCstkplM_epnmY/pub?gid=0&single=true&output=csv" },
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
