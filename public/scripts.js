// scripts.js

// Function to fetch videos from the server and display them in the video gallery
async function fetchAndDisplayVideos() {
  try {
    // Fetch video data from the server
    const response = await fetch('/api/videos');
    
    // Check for successful response
    if (!response.ok) {
      throw new Error(`Failed to fetch videos: ${response.status}`);
    }

    // Parse response as JSON
    const videos = await response.json();

    // Find the container for videos
    const videoContainer = document.getElementById("videos-container");
    videoContainer.innerHTML = ""; // Clear existing content

    // Loop through the video data and create HTML elements for each video
    videos.forEach(video => {
      const { id, title, description, tags, videoPath } = video;

      // Create a video item div
      const videoItem = document.createElement("div");
      videoItem.classList.add("video-item");

      // Format tags for display
      const formattedTags = Array.isArray(tags) ? tags.join(', ') : tags;

      // Set inner HTML for the video item
      videoItem.innerHTML = `
        <h3>${title}</h3>
        <p class="tags">${formattedTags}</p>
        <p>${description}</p>
        <video controls width="320">
          <source src="${videoPath}" type="video/mp4">
          Your browser does not support the video tag.
        </video>
        <button class="delete-btn" data-id="${id}">Delete</button>
      `;

      // Add delete button functionality
      const deleteButton = videoItem.querySelector(".delete-btn");
      deleteButton.addEventListener("click", async () => {
        try {
          // Send DELETE request to the server
          const response = await fetch(`/api/videos/${id}`, {
            method: "DELETE",
          });

          if (!response.ok) {
            throw new Error(`Failed to delete video: ${response.status}`);
          }

          // Remove the video item from the UI
          videoContainer.removeChild(videoItem);
          console.log("Video deleted successfully.");
        } catch (error) {
          console.error("Error deleting video:", error);
        }
      });

      // Append the video item to the container
      videoContainer.appendChild(videoItem);
    });

  } catch (error) {
    console.error("Error fetching and displaying videos:", error);
    const videoContainer = document.getElementById("videos-container");
    videoContainer.innerHTML = "<p>Error loading videos.</p>";
  }
}
  
// Get elements
const searchInput = document.getElementById("search-input");
const searchDropdown = document.getElementById("search-dropdown");
const searchResultsList = document.getElementById("search-results-list");
const loadingSpinner = document.getElementById("loading-spinner"); // Get the spinner element

// Event listener for typing in the search input
searchInput.addEventListener("input", function () {
  const searchQuery = searchInput.value.trim();

  if (searchQuery) {
    // Show the spinner while fetching data
    loadingSpinner.style.display = "block";
    searchDropdown.style.display = "none"; // Hide dropdown until results are ready

    // Send request to the server with the search query
    fetch(`/api/videos/search?q=${searchQuery}`)
      .then((response) => response.json())
      .then((data) => {
        // Hide the spinner and display the dropdown
        loadingSpinner.style.display = "none";
        displaySearchDropdown(data);
      })
      .catch((error) => {
        console.error("Error during search:", error);
        loadingSpinner.style.display = "none"; // Hide spinner on error
        searchDropdown.style.display = "none"; // Hide dropdown if there's an error
      });
  } else {
    loadingSpinner.style.display = "none"; // Hide spinner if search input is empty
    searchDropdown.style.display = "none"; // Hide dropdown if search input is empty
  }
});

// Function to display the dropdown with search results
function displaySearchDropdown(results) {
  // Clear previous results
  searchResultsList.innerHTML = "";

  if (results.length === 0) {
    searchDropdown.style.display = "none"; // Hide dropdown if no results
    return;
  }

  // Show the dropdown
  searchDropdown.style.display = "block";

  // Populate the dropdown with the search results
  results.forEach((video) => {
    const listItem = document.createElement("li");
    listItem.textContent = video.title; // Display the video title in the dropdown

    // Add click event for selecting a video from the dropdown
    listItem.addEventListener("click", function () {
      window.location.href = `/video/${video.id}`; // Redirect to video page
    });

    searchResultsList.appendChild(listItem);
  });
}

// Hide the dropdown if the user clicks outside of the search area
document.addEventListener("click", function (event) {
  if (!event.target.closest(".search-container")) {
    searchDropdown.style.display = "none"; // Hide dropdown if click is outside search area
  }
});

  // Fetch and display videos when the page loads
  window.onload = fetchAndDisplayVideos;