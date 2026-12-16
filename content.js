// Configuration
const GITHUB_API_TOKEN = "";
const GITHUB_REPO_OWNER = "rithikg24";
const GITHUB_REPO_NAME = "CodeChef-Solutions";

// File extension mapping

const FILE_EXTENSIONS = {
  "PyPy 3": ".py",
  Python3: ".py",
  Python: ".py",

  "C++": ".cpp",
  "C++17": ".cpp",
  "C++20": ".cpp",
  "C++14": ".cpp",

  C: ".c",
  Java: ".java",
  "C#": ".cs",
  JavaScript: ".js",
  Ruby: ".rb",
  Swift: ".swift",
  Go: ".go",
  Kotlin: ".kt",
  Scala: ".scala",
  Rust: ".rs",
  PHP: ".php",
  TypeScript: ".ts",
  R: ".r",
  SQL: ".sql",
  "MS SQL Server": ".sql",
  OracleDB: ".sql",
};

// Helper functions

function extractProblemTitle(doc) {
  // Try to find a short heading inside the problem statement.
  const root = doc.querySelector("#problem-statement");

  if (root) {
    const headings = [...root.querySelectorAll("h1, h2, h3")];

    const title = headings
      .map((el) => el.innerText.trim())
      .find(
        (text) =>
          text.length > 0 &&
          text.length < 100 &&
          !/^(input|output|constraints|sample)/i.test(text),
      );

    if (title) return title;
  }

  // Fallback to browser page title.
  const pageTitle = doc.title.replace(/\s*[-|]\s*CodeChef.*$/i, "").trim();

  if (pageTitle && pageTitle.length < 100) {
    return pageTitle;
  }

  return extractProblemCode(doc);
}

function formatTitleForFilename(title) {
  return title
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 60);
}

function convertArrayToString(arr) {
  return arr.join("\n");
}

function extractProblemStatement(document) {
  const problemStatementElement = document.getElementById("problem-statement");
  const problemStatementParts = [];

  Array.from(problemStatementElement.children).forEach((child) => {
    if (child.classList.contains("_input_output__table_1x1re_194")) {
      const preTags = child.querySelectorAll("pre");
      if (preTags.length >= 2) {
        problemStatementParts.push("<h4>Input:</h4>");
        problemStatementParts.push(preTags[0].outerHTML);
        problemStatementParts.push("<h4>Output:</h4>");
        problemStatementParts.push(preTags[1].outerHTML);
      }
    } else {
      problemStatementParts.push(child.outerHTML);
    }
  });

  return problemStatementParts;
}

function extractProblemCode(document) {
  const urlParts = document.URL.split("/");
  return urlParts[urlParts.length - 1].split("?")[0];
}

function extractProblemDifficulty(doc) {
  // Try the existing CodeChef selector first.
  const difficultyElement = doc.querySelector(
    "span._value_lvmtf_32._dark_lvmtf_29",
  );

  if (difficultyElement?.textContent.trim()) {
    return difficultyElement.textContent.trim();
  }

  // Fallback: search for a Difficulty label.
  const elements = [...doc.querySelectorAll("div, span, p")];

  for (const element of elements) {
    if (
      element.children.length === 0 &&
      element.textContent.trim() === "Difficulty"
    ) {
      const value = element.nextElementSibling;

      if (value?.textContent.trim()) {
        return value.textContent.trim();
      }
    }
  }

  return "Not available";
}

async function fetchSubmissionCode(submissionId) {
  const plainCodeURL = "https://www.codechef.com/viewplaintext/";
  try {
    const response = await fetch(plainCodeURL + submissionId);
    const html = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const preTag = doc.querySelector("pre");
    const codeContent = preTag.innerHTML;
    const tempElement = document.createElement("textarea");
    tempElement.innerHTML = codeContent;
    return tempElement.value;
  } catch (error) {
    console.error("Error fetching the Code", error);
    return "Error fetching the Code";
  }
}

function createStatusElement() {
  let statusElement = document.getElementById("codesync-status");

  if (statusElement) {
    return statusElement;
  }

  statusElement = document.createElement("div");
  statusElement.id = "codesync-status";

  Object.assign(statusElement.style, {
    position: "fixed",
    bottom: "20px",
    right: "20px",
    zIndex: "999999",
    padding: "12px 18px",
    background: "#1e1e1e",
    color: "#00e676",
    border: "1px solid #00e676",
    borderRadius: "8px",
    fontSize: "13px",
    fontFamily: "Arial, sans-serif",
    boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
  });

  statusElement.textContent = "CodeSync Initializing...";

  document.body.appendChild(statusElement);

  return statusElement;
}

function updateStatusElement(statusText, statusColor) {
  const statusElement = createStatusElement();

  statusElement.textContent = statusText;
  statusElement.style.color = statusColor;
  statusElement.style.borderColor = statusColor;
}

function utoa(str) {
  return btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function (match, p1) {
      return String.fromCharCode("0x" + p1);
    }),
  );
}

async function uploadReadmeToGithub(problemStatement, problemCode, fileName) {
  const filePath = `${problemCode}-${fileName}/README.md`;
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`;

  const body = {
    message: "Create README - CodeSync",
    content: utoa(problemStatement),
  };

  try {
    const response = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `token ${GITHUB_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      console.log("Readme uploaded/updated successfully");
    } else {
      console.error("Failed to upload/update Readme");
    }
  } catch (error) {
    console.error("Error uploading README:", error);
  }
}

async function uploadCodeToGithub(
  code,
  filePath,
  commitMessage,
  problemStatement,
  fileName,
  problemCode,
) {
  const apiUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`;

  try {
    const response = await fetch(apiUrl, {
      headers: { Authorization: `token ${GITHUB_API_TOKEN}` },
    });

    let method = "PUT";
    let body = {
      message: commitMessage,
      content: utoa(code),
    };

    let fileExists = false;

    if (response.ok) {
      const data = await response.json();
      body.sha = data.sha;
      fileExists = true;
    } else {
      await uploadReadmeToGithub(problemStatement, problemCode, fileName);
    }

    const updateResponse = await fetch(apiUrl, {
      method: method,
      headers: {
        Authorization: `token ${GITHUB_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (updateResponse.ok) {
      updateStatusElement(
        `Successfully ${fileExists ? "Updated" : "Uploaded"} to Github.`,
        "#00FF00",
      );
      return true;
    } else {
      updateStatusElement("Failed to Upload to Github.", "#FF0000");
      return false;
    }
  } catch (error) {
    console.error("Error:", error);
    updateStatusElement("Error Uploading to Github.", "#FF0000");
    return false;
  }
}

// Main functionality

// Main functionality - Updated CodeChef submission detection

(function () {
  console.log("CodeSync initialized:", document.URL);

  let activeObserver = null;
  let detectionTimer = null;
  let submissionInProgress = false;

  // Find the actual My Submissions section
  function getMySubmissionsSection() {
    const heading = [...document.querySelectorAll("h1")].find(
      (h) => h.textContent.trim() === "My Submissions",
    );

    return heading?.parentElement || null;
  }

  // Extract submissions using the current CodeChef DOM
  function getMyLatestSubmission() {
    const section = getMySubmissionsSection();

    if (!section) return [];

    const cards = [
      ...section.querySelectorAll('div[class*="_data__container"]'),
    ];

    return cards
      .map((card) => {
        const fields = {};

        card.querySelectorAll('div[class*="_table__box"]').forEach((box) => {
          const key = box.querySelector('[class*="_key_"]');
          const value = box.querySelector('[class*="_value_"]');

          if (key && value) {
            fields[key.textContent.trim()] = value.textContent.trim();
          }

          box
            .querySelectorAll('[class*="_item__container"]')
            .forEach((item) => {
              const itemKey = item.querySelector('[class*="_key_"]');
              const itemValue = item.querySelector('[class*="_value_"]');

              if (itemKey && itemValue) {
                fields[itemKey.textContent.trim()] =
                  itemValue.textContent.trim();
              }
            });
        });

        const link = card.querySelector('a[href*="/viewsolution/"]');

        return {
          id: link?.textContent.trim(),
          url: link?.href,
          verdict: fields.Result,
          language: fields.Lang,
          time: fields.Time,
          memory: fields.Mem,
          date: fields.Date,
        };
      })
      .filter((submission) => submission.id);
  }

  // Get existing submission IDs before submitting
  function getExistingSubmissionIds() {
    return new Set(getMyLatestSubmission().map((s) => s.id));
  }

  // Open the Submissions tab
  function openSubmissionsTab() {
    const tabs = [...document.querySelectorAll('[role="tab"], button')];

    const tab = tabs.find((el) => el.textContent.trim() === "Submissions");

    if (tab) {
      tab.click();
      console.log("Opened Submissions tab");
    }
  }

  // Stop monitoring
  function stopDetection() {
    if (activeObserver) {
      activeObserver.disconnect();
      activeObserver = null;
    }

    if (detectionTimer) {
      clearInterval(detectionTimer);
      detectionTimer = null;
    }

    submissionInProgress = false;
  }

  // Process only a newly created Accepted submission
  async function processAcceptedSubmission(submission) {
    console.log("New Accepted submission:", submission);

    stopDetection();

    updateStatusElement("Accepted! Getting submission details...", "#00FF00");

    try {
      const problemStatement = extractProblemStatement(document);
      const problemStatementString = convertArrayToString(problemStatement);

      const problemCode = extractProblemCode(document);
      const problemDifficulty = extractProblemDifficulty(document);

      const programmingLanguage = submission.language;

      const fileExtension = FILE_EXTENSIONS[programmingLanguage] || ".txt";

      const problemTitle = extractProblemTitle(document);

      const fileName = formatTitleForFilename(problemTitle);

      // Keep folder name predictable and short.
      const folderName = `${problemCode}-${fileName}`;

      const filePath = `${folderName}/${fileName}${fileExtension}`;

      console.log("Problem Code:", problemCode);
      console.log("Problem Title:", problemTitle);
      console.log("Folder Name:", folderName);
      console.log("Code File:", filePath);

      const commitMessage =
        `Time: ${submission.time || "N/A"} ` +
        `Space: ${submission.memory || "N/A"} - CodeSync`;

      const completeReadme = `
# ${problemTitle}

| Property | Details |
|---|---|
| Problem Code | ${problemCode} |
| Difficulty | ${problemDifficulty} |
| Language | ${programmingLanguage} |
| Execution Time | ${submission.time || "N/A"} |
| Memory | ${submission.memory || "N/A"} |
| Verdict | ${submission.verdict} |

**Problem Link:** [View on CodeChef](${document.URL})

---

## Problem Statement

${problemStatementString}
`;

      updateStatusElement("Fetching submitted source code...", "#00FF00");

      const code = await fetchSubmissionCode(submission.id);

      if (!code || code === "Error fetching the Code") {
        throw new Error("Unable to fetch submission source code");
      }

      updateStatusElement("Uploading to GitHub...", "#00FF00");

      const success = await uploadCodeToGithub(
        code,
        filePath,
        commitMessage,
        completeReadme,
        fileName,
        problemCode,
      );

      if (!success) {
        throw new Error("GitHub upload failed");
      }

      updateStatusElement("Successfully uploaded to GitHub!", "#00FF00");

      console.log("CodeSync upload completed:", submission.id);
    } catch (error) {
      console.error("CodeSync processing error:", error);

      updateStatusElement("Error: " + error.message, "#FF0000");
    }
  }

  // Monitor for a new submission
  function monitorNewSubmission(previousIds) {
    if (submissionInProgress) return;

    submissionInProgress = true;

    updateStatusElement("Waiting for submission verdict...", "#FFA500");

    let attempts = 0;
    const maxAttempts = 180; // 90 seconds

    // Open submissions tab after the submit request has started
    setTimeout(openSubmissionsTab, 2000);

    function checkSubmission() {
      if (!submissionInProgress) return;

      attempts++;

      const submissions = getMyLatestSubmission();

      const newSubmission = submissions.find((s) => !previousIds.has(s.id));

      if (newSubmission) {
        console.log("New submission detected:", newSubmission);

        if (newSubmission.verdict === "Accepted") {
          processAcceptedSubmission(newSubmission);
          return;
        }

        if (
          newSubmission.verdict &&
          newSubmission.verdict !== "In Queue" &&
          newSubmission.verdict !== "Running"
        ) {
          stopDetection();

          updateStatusElement(
            "Submission verdict: " + newSubmission.verdict,
            "#FF4444",
          );

          console.log("Not uploading: submission was not Accepted.");

          return;
        }
      }

      if (attempts >= maxAttempts) {
        stopDetection();

        updateStatusElement("Submission detection timed out.", "#FF4444");

        console.error("No new Accepted submission detected.");
      }
    }

    activeObserver = new MutationObserver(checkSubmission);

    activeObserver.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    detectionTimer = setInterval(checkSubmission, 500);

    checkSubmission();
  }

  // Handle Submit button
  function handleSubmitButtonClick() {
    if (submissionInProgress) {
      console.log("A submission is already being monitored.");
      return;
    }

    console.log("Submit button clicked");

    const previousIds = getExistingSubmissionIds();

    console.log("Existing submission IDs:", [...previousIds]);

    monitorNewSubmission(previousIds);
  }

  // Attach listener safely
  function attachSubmitButtonListener() {
    const submitBtn = document.getElementById("submit_btn");

    if (!submitBtn) return;

    if (submitBtn.dataset.codesyncAttached === "true") {
      return;
    }

    submitBtn.addEventListener("click", handleSubmitButtonClick);

    submitBtn.dataset.codesyncAttached = "true";

    console.log("CodeSync: Submit listener attached");

    updateStatusElement("CodeSync Active", "#00FF00");
  }

  // Wait for CodeChef's dynamically rendered button
  const buttonObserver = new MutationObserver(() => {
    attachSubmitButtonListener();
  });

  buttonObserver.observe(document.body, {
    childList: true,
    subtree: true,
  });

  attachSubmitButtonListener();

  console.log("CodeSync monitoring initialized.");
})();
