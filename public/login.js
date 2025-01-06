document.addEventListener("DOMContentLoaded", function () {
  const showSignUp = document.getElementById("showSignUp");
  const showLogin = document.getElementById("showLogin");
  const signupForm = document.getElementById("signupForm");
  const loginForm = document.getElementById("loginForm");

  // Ensure elements exist before adding event listeners
  if (showSignUp || showLogin || signupForm || loginForm) {
    showSignUp.addEventListener("click", function () {
      loginForm.classList.remove("active-form");
      signupForm.classList.add("active-form");
    });

    showLogin.addEventListener("click", function () {
      signupForm.classList.remove("active-form");
      loginForm.classList.add("active-form");
    });

    // Handle signup form submission
    signupForm.addEventListener("submit", function (event) {
      event.preventDefault(); // Prevent form submission to validate the input first

      const password = document.getElementById("signup-password").value;
      const confirmPassword = document.getElementById("confirm-password").value;
      const errorMessage = document.getElementById("error-message");

      // Clear any previous error messages
      errorMessage.style.display = "none";
      errorMessage.textContent = "";

      // Check if passwords match
      if (password !== confirmPassword) {
        errorMessage.textContent = "Passwords do not match."; // Set the error message text
        errorMessage.style.display = "block"; // Show the error message
        return; // Prevent form submission if passwords do not match
      }

      // Proceed with sign-up (you can send the request here to your server if needed)
      const username = document.getElementById("signup-username").value;
      fetch("/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error('Signup failed');
          }
          return response.json();
        })
        .then((data) => {
          alert("Sign up successful! Please log in.");
          signupForm.classList.remove("active-form");
          loginForm.classList.add("active-form");
        })
        .catch((error) => {
          console.error("Error during signup:", error);
          alert("An error occurred during signup.");
        });
    });

    // Handle login form submission
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault(); // Prevent the default form submission behavior

      const username = document.getElementById("login-username").value;
      const password = document.getElementById("login-password").value;

      fetch("/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error("Network response was not ok: " + response.statusText);
          }
          return response.json();
        })
        .then((data) => {
          if (data.message === "Invalid username or password.") {
            alert("Invalid login credentials.");
          } else {
            // alert("Login successful! Redirecting...");
            window.location.href = "/index"; // Replace with the appropriate redirect URL
          }
        })
        .catch((error) => {
          console.error("Error during login:", error);
          alert("An error occurred while logging in.");
        });
    });
  } else {
    console.error("Required elements not found in the DOM.");
  }

  // Fetch and display username after login
  fetch("/api/username", {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${localStorage.getItem("token")}`
    }
  })
  .then((response) => {
    if (!response.ok) {
      throw new Error("User not authenticated");
    }
    return response.json();
  })
  .then((data) => {
    document.getElementById("usernameDisplay").textContent = data.username;
  })
  .catch((error) => {
    console.error("Error fetching username:", error);
  });
});
