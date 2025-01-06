let menuIcon = document.querySelector(".menu-icon");
let sidebar = document.querySelector(".sidebar");
let container = document.querySelector("#videos-gallery");

//  let menuIcon = document.querySelector(".menu-icon")

// menuIcon.onclick = function(){
//     sidebar.classList.toggle("small-sidebar");
//     container.classList.toggle("#large-videos-gallery");
// }

menuIcon.onclick = function () {
  sidebar.classList.toggle("small-sidebar");

  // Toggle the id by checking the current id and setting a new one
  if (container.id === "videos-gallery") {
    container.id = "large-videos-gallery";
  } else {
    container.id = "videos-gallery";
  }
};
