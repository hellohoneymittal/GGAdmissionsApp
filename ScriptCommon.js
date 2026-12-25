function convertDateTimeString(dateString) {
  const date = moment(dateString, "DD-MM-YYYY HH:mm:ss");
  return date.isValid() ? date.format("DD MMM YYYY HH:mm A") : "";
}

function HidePopup(id) {
  document.getElementById(id).style.display = "none";
}

function IsLoading(status) {
  const spinner = document.getElementById("loadingSpinner");
  if (spinner) spinner.style.display = status ? "flex" : "none";
}

function generatePassword(name) {
  const specialChars = "@#$%&=+";

  const firstTwoLetters = name.substring(0, 2).toLowerCase(); // 2 letters
  const special = specialChars.charAt(
    Math.floor(Math.random() * specialChars.length),
  ); // 1 special char
  const timePart = Date.now().toString().slice(-4); // Last 4 digits for high uniqueness

  // Total: 2 (letters) + 1 (symbol) + 4 (timestamp) = 7 characters
  const password = `${firstTwoLetters}${special}${timePart}`;

  return password;
}

function GetControlValue(id, type = "input") {
  if (type.toString().toLowerCase() == "checkbox") {
    return document.getElementById(id)?.checked ?? "false";
  }
  return document.getElementById(id)?.value ?? "";
}

//#region Common Method

//#endregion common method

// Function to generate table rows based on server data

function SHOW_INFO_POPUP(message) {
  const element = document.getElementById("infoMessage");
  if (!element) return;

  element.textContent = String(message ?? "").replace(/<br\s*\/?\s*>/gi, "\n");
  document.getElementById("infoPopup")?.style.setProperty("display", "flex");
}

function SHOW_SUCCESS_POPUP(message) {
  const element = document.getElementById("successMessage");
  if (!element) return;

  element.textContent = String(message ?? "").replace(/<br\s*\/?\s*>/gi, "\n");
  document.getElementById("successPopup")?.style.setProperty("display", "flex");
}

// Function to show the error popup
function SHOW_ERROR_POPUP(message) {
  const element = document.getElementById("errorMessage");
  if (!element) return;

  element.textContent = String(message ?? "").replace(/<br\s*\/?\s*>/gi, "\n");
  document.getElementById("errorPopup")?.style.setProperty("display", "flex");
}

function CLOSE_INFO_POPUP(popupId) {
  document.getElementById(popupId).style.display = "none";
}

function SHOW_CONFIRMATION_POPUP(
  message,
  yesCallback,
  noCallback = CLOSE_CONFIRMATION_POPUP,
) {
  const popup = document.getElementById("confirmationPopup");
  const popupMessage = document.getElementById("confirmationMessage");
  const yesButton = document.getElementById("confirmationYesButton");
  const noButton = document.getElementById("confirmationNoButton");

  // Set the message dynamically
  popupMessage.textContent = message;

  // Assign event handlers dynamically
  yesButton.onclick = async () => {
    await yesCallback();
    CLOSE_CONFIRMATION_POPUP();
  };
  noButton.onclick = () => {
    noCallback();
  };

  // Show the popup
  popup.style.display = "flex";
}

function CLOSE_CONFIRMATION_POPUP() {
  document.getElementById("confirmationPopup").style.display = "none";
}

// Example YES and NO callbacks

async function API_HANDLER_AXIOS(request) {
  IsLoading(true);

  try {
    const response = await axios.post(APPLICATION_URL, JSON.stringify(request));
    const data = response?.data;

    if (data?.status) return data;

    console.error("API returned an unsuccessful response:", data);
    return {
      status: false,
      data: typeof data?.data === "string" ? data.data : FAILURE_MESSAGE,
    };
  } catch (error) {
    console.error("API request failed:", error);
    return {
      status: false,
      data: error?.message || FAILURE_MESSAGE,
    };
  } finally {
    IsLoading(false);
  }
}

function SHOW_SPECIFIC_DIV(divId) {
  // Select all divs with class 'popup'
  const allPopups = document.querySelectorAll(".popup");

  // Hide all popups by setting display to 'none'
  allPopups.forEach((popup) => {
    popup.style.display = "none";
  });

  // Show the specific div with the provided divId
  const targetDiv = document.getElementById(divId);
  if (targetDiv) {
    targetDiv.style.display = "flex"; // Adjust display style as per need
  } else {
    console.error(`Div with id '${divId}' not found.`);
  }
}

function SHOW_CONFIRMATION_GRID_POPUP(
  gridData,
  columnNames, // Array of objects containing both display name and actual name [ { displayName: "Item", actualName: "Item" },]
  yesCallback,
  yesLabel = "Yes",
  noLabel = "No",
  statusText = "",
  noCallback = CLOSE_CONFIRMATION_GRID_POPUP,
) {
  const popup = document.getElementById("confirmationGridPopup");
  const gridContainer = document.getElementById("confirmationGridContainer");
  const yesButton = document.getElementById("confirmationGridYesButton");
  const noButton = document.getElementById("confirmationGridNoButton");
  const statusTextElement = document.getElementById(
    "confirmationGridStatusText",
  );

  // Set custom button labels
  yesButton.textContent = yesLabel;
  noButton.textContent = noLabel;

  // Clear any existing content in the grid container
  gridContainer.innerHTML = "";
  statusTextElement.textContent = statusText;

  // Create the table element and headers dynamically
  const table = document.createElement("table");
  table.style.width = "100%";
  table.style.borderCollapse = "collapse";

  const thead = document.createElement("thead");
  thead.id = "confirmationGridTHead";
  thead.classList.add("table-header");
  const headerRow = document.createElement("tr");

  // Add table headers dynamically from columnNames array
  columnNames.forEach((column) => {
    const th = document.createElement("th");
    th.textContent = column.displayName; // Use displayName for the header
    th.style.textAlign = "center";
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  tbody.id = "confirmationGridTBody";

  // Populate table rows dynamically from gridData
  gridData.forEach((item) => {
    const row = document.createElement("tr");

    // Add each data field into a new table cell (td)
    columnNames.forEach((column) => {
      const td = document.createElement("td");
      td.textContent = item[column.actualName] ? item[column.actualName] : ""; // Use actualName to access the data
      row.appendChild(td);
    });

    tbody.appendChild(row);
  });
  table.appendChild(tbody);

  // Append the table to the grid container
  gridContainer.appendChild(table);

  // Assign event handlers dynamically
  yesButton.onclick = () => {
    yesCallback();
    CLOSE_CONFIRMATION_GRID_POPUP();
  };
  noButton.onclick = () => {
    noCallback();
  };

  // Show the popup
  popup.style.display = "flex";
}

function CLOSE_CONFIRMATION_GRID_POPUP() {
  document.getElementById("confirmationGridPopup").style.display = "none";
}

async function CALL_API(apiType, data) {
  const request = {
    apiType,
    inputData: data,
  };

  return API_HANDLER_AXIOS(request);
}

function populateActionGrid(
  inputType,
  inputMsg,
  columnNames,
  gridData,
  instance = 0,
) {
  const gridContainer = document.getElementById(
    inputType + "GridContainer_" + instance,
  );
  const statusTextElement = document.getElementById(
    inputType + "GridStatusText_" + instance,
  );
  let totalRows = 0;

  // Clear any existing content in the grid container
  statusTextElement.textContent = inputMsg;

  // Create the table element and headers dynamically
  let table = document.getElementById(inputType + "GridTable_" + instance);

  const thead = document.getElementById(`${inputType}GridTHead_${instance}`);
  thead.replaceChildren();

  const headerRow = document.createElement("tr");
  headerRow.id = `${inputType}GridTHRow_${instance}`;

  // Add table headers dynamically from columnNames array
  columnNames.forEach((column) => {
    const th = document.createElement("th");
    th.textContent = column; // Use displayName for the header
    th.style.textAlign = "center";
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.getElementById(`${inputType}GridTBody_${instance}`);
  tbody.replaceChildren();

  // Populate table rows dynamically from gridData
  for (let key in gridData) {
    const row = document.createElement("tr");
    let spiritualFlag = gridData[key]["Spiritual Mentor's Name"] == "" ? 0 : 1;
    row.id = `${inputType}GridTRow_${instance}_${totalRows}`;
    row.dataset.name = `TableRow_${gridData[key]["row"]}_${gridData[key]["Student Name"]}_${spiritualFlag}_${key}`;

    if (gridData[key]["red"] != null && gridData[key]["red"] == 1) {
      row.style.backgroundColor = "#b81414";
      row.style.color = "white";
    }

    // Add each data field into a new table cell (td)
    columnNames.forEach((column) => {
      if (gridData[key][column] == null) return;
      const td = document.createElement("td");
      td.textContent = gridData[key][column];
      row.appendChild(td);
    });

    totalRows++;

    tbody.appendChild(row);
  }
  table.appendChild(tbody);

  // Append the table to the grid container
  gridContainer.appendChild(table);
  return totalRows;
}

function buildFieldValueGridMap(rowNum, inputData, inputColumns) {
  const columns = [
    {
      displayName: "Field",
      actualName: "field",
    },
    {
      displayName: "Value",
      actualName: "value",
    },
  ];

  const gridData = [];

  for (let key in inputData) {
    if (inputData[key]["row"] != rowNum) continue;

    inputColumns.forEach((column) => {
      if (inputData[key][column] == null) return;
      gridData.push({
        value:
          column == "Test Date"
            ? inputData[key][column] == "Unscheduled"
              ? "Unscheduled"
              : convertDateTimeString(inputData[key][column])
            : inputData[key][column],
        field: column,
      });
    });
  }

  return { gridData, columns };
}

function updateDetails(rowTBR, updateMsg, inputData, studentName, id = "") {
  SHOW_CONFIRMATION_POPUP(updateMsg, async () => {
    const response = await CALL_API(API_TYPE_CONSTANT.UPDATE, inputData);

    if (response) {
      if (!response.data.includes("Done")) {
        SHOW_ERROR_POPUP(response.data);
      } else {
        SHOW_SUCCESS_POPUP(`Details for ${studentName} updated Successfully!`);
        rowTBR.remove();
        HidePopup("rejectPopup");
        if (id != "") SHOW_SPECIFIC_DIV(id);
      }
    } else SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
  });
}

function buildFieldValueGrid(formId) {
  const columns = [
    {
      displayName: "Field",
      actualName: "field",
    },
    {
      displayName: "Value",
      actualName: "value",
    },
  ];

  const form = document.getElementById(formId);

  const gridData = [];
  const processed = new Set();

  const elements = form.querySelectorAll("input, select, textarea");

  elements.forEach((el) => {
    // Skip hidden / disabled
    if (el.disabled || el.offsetParent === null) return;

    // Skip elements without id
    if (!el.id && el.type !== "radio") return;

    /* ---------- RADIO GROUP (Gender) ---------- */
    if (el.type === "radio") {
      if (processed.has(el.name)) return;

      const checked = form.querySelector(
        `input[type="radio"][name="${el.name}"]:checked`,
      );

      const labelText =
        el.closest(".radio-group")?.querySelector("label")?.innerText ||
        el.name;

      gridData.push({
        field: labelText,
        value: checked ? checked.nextSibling.textContent.trim() : "",
      });

      processed.add(el.name);
      return;
    }

    /* ---------- NORMAL INPUT / SELECT / TEXTAREA ---------- */
    const label =
      el.previousElementSibling && el.previousElementSibling.tagName === "LABEL"
        ? el.previousElementSibling.innerText
        : el.id;

    if (el.tagName === "INPUT" && el.type === "date") {
      gridData.push({
        field: label,
        value: convertDate(el.value),
      });
      processed.add(el.id);
      return;
    }

    if (
      el.tagName === "INPUT" &&
      el.type === "text" &&
      el.inputMode !== "numeric"
    )
      el.value = convertName(el.value);

    gridData.push({
      field: label,
      value: el.value,
    });

    processed.add(el.id);
  });

  return { gridData, columns };
}
