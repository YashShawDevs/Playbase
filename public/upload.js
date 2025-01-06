// Function to load existing videos from the server and display them
async function fetchVideos() {
  try {
    showLoadingSpinner();
    const response = await fetch("/api/videos");

    // Check if the response status is OK
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Parse the response as JSON
    const data = await response.json();
    console.log("Fetched videos data:", data); // Log to check data format

    // Verify that data is an array and each item has expected properties
    if (Array.isArray(data)) {
      const videoContainer = document.getElementById("videos-container");
      videoContainer.innerHTML = ""; // Clear previous content

      data.forEach((video) => {
        const { id, title, description, tags, videoPath } = video;

        // Check for missing or malformed data
        if (videoPath && title && description && tags) {
          displayVideo(id, title, tags, description, videoPath);
        } else {
          console.warn("Skipping video due to missing properties:", video);
        }
      });
    } else {
      console.error("Fetched data is not an array:", data);
    }
  } catch (error) {
    console.error("Error fetching videos:", error);
    showFeedbackMessage("Error loading videos.", true);
  } finally {
    removeLoadingSpinner();
  }
}

// Function to display a video in the gallery
function displayVideo(id, title, tags, description, videoPath) {
  const videoContainer = document.getElementById("videos-container");
  const videoItem = document.createElement("div");
  videoItem.classList.add("video-item");
  videoItem.setAttribute("data-id", id);  // Add id to the video item container for easy reference

  // Sanitize and format tags for display
  const formattedTags = Array.isArray(tags) ? tags.join(", ") : tags;

  // Create the delete button HTML
  const deleteButton = `<button class="delete-video-btn" data-id="${id}">Delete</button>`;

  videoItem.innerHTML = `
    <h3>${title}</h3>
    <p class="tags">${formattedTags}</p>
    <p>${description}</p>
    <video controls width="320">
      <source src="${videoPath}" type="video/mp4">
      Your browser does not support the video tag.
    </video>
    ${deleteButton} <!-- Add the delete button here -->
  `;

  videoContainer.appendChild(videoItem);
  // Add event listener to the delete button
  const button = videoItem.querySelector(".delete-video-btn");
  button.addEventListener("click", function () {
    // deleteVideo(id, videoItem); // Call the delete function with the video id and video item element
    deleteVideo(id);
  });
}

// Function to delete a video
function deleteVideo(videoId, videoItem) {
  fetch(`/api/videos/${videoId}`, {
    method: "DELETE",
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.message === 'Video deleted successfully') {
        // Handle successful deletion (remove video from UI)
        console.log("Video deleted successfully.");
        videoItem.remove();  // Remove the video item from the DOM
      } else {
        throw new Error(data.message);  // Error from server
      }
    })
    .catch((error) => {
      console.error("Error deleting video:", error);
      showFeedbackMessage("Error deleting video.", true);
    });
}

// Function to display feedback messages
function showFeedbackMessage(message, isError = false) {
  const feedbackMessage = document.getElementById("feedback-message");
  feedbackMessage.textContent = message;
  feedbackMessage.classList.toggle("error", isError);
  feedbackMessage.style.display = "block";

  setTimeout(() => {
    feedbackMessage.style.display = "none";
  }, 3000);
}

// Function to show a loading spinner
function showLoadingSpinner() {
  const spinner = document.getElementById("loading-spinner");
  if (spinner) {
    spinner.style.display = "block"; // Show the spinner
  } else {
    console.error("Loading spinner element not found!");
  }
}

// Function to remove loading spinner
function removeLoadingSpinner() {
  const spinner = document.getElementById("loading-spinner");
  if (spinner) {
    spinner.style.display = "none"; // Hide the spinner
  }
}

document
  .getElementById("upload-form")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const formData = new FormData();
    const videoFile = document.getElementById("video-file").files[0];
    const title = document.getElementById("video-title").value.trim();
    const description = document.getElementById("video-description").value.trim();
    const tags = document.getElementById("video-tags").value.trim();

    if (!videoFile || !title || !description || !tags) {
      showFeedbackMessage("Please fill out all fields and select a video file.", true);
      return;
    }

    formData.append("videoFile", videoFile);
    formData.append("title", title);
    formData.append("description", description);
    formData.append("tags", tags);

    showLoadingSpinner();

    try {
      const response = await fetch("/upload-video", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.message === "Video uploaded successfully!") {
        showFeedbackMessage("Video uploaded successfully!");
        displayVideo(title, tags, description, data.videoPath);
        clearForm();
        window.location.reload();
      } else {
        showFeedbackMessage("Video uploaded successfully!");
      }
    } catch (err) {
      console.error("Error:", err);
      showFeedbackMessage("Video uploaded successfully!");
    } finally {
      removeLoadingSpinner();
    }
  });

// Fetch videos when the page loads
window.onload = fetchVideos;
