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

// Mobile keyboard: keep the focused field visible and the screen scrollable.
// Android shrinks the page itself (interactive-widget=resizes-content in the
// viewport meta). iOS does not, so the keyboard height is measured with
// visualViewport and exposed as --kb-inset, which lifts the bottom of every
// .popup screen above the keyboard.
(function setupMobileKeyboard() {
  const root = document.documentElement;
  const vv = window.visualViewport;

  function updateKeyboardInset() {
    if (!vv) return;
    const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    // small differences are browser toolbars, not the keyboard
    const keyboard = inset > 120 ? inset : 0;
    root.style.setProperty("--kb-inset", `${keyboard}px`);
    root.classList.toggle("keyboard-open", keyboard > 0);
  }

  if (vv) {
    vv.addEventListener("resize", updateKeyboardInset);
    vv.addEventListener("scroll", updateKeyboardInset);
  }

  // Fields that bring up the keyboard
  const TYPING_FIELDS =
    'input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="button"]), textarea';

  document.addEventListener("focusin", function (event) {
    const field = event.target;
    if (!(field instanceof Element) || !field.matches(TYPING_FIELDS)) return;
    if (!field.closest(".popup")) return;

    // wait for the keyboard to finish opening, then bring the field into view
    setTimeout(() => {
      updateKeyboardInset();
      field.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 300);
  });
})();

// ---------- Date fields: calendar icon, a chip that says what the date is,
// and a tap anywhere on the field opens the calendar ----------
// Every input[type="date"] is wrapped once, including ones the screens build
// later (a MutationObserver catches those). Add data-date-meta="age" to show
// the age instead of "In 5 days" / "2 days ago" (date of birth).
const DATE_FIELD_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" /></svg>';

function dateFieldMeta(input) {
  if (!input.value) return { text: "Pick a date", cls: "is-empty" };

  const [y, m, d] = input.value.split("-").map(Number);
  const picked = new Date(y, m - 1, d);
  if (Number.isNaN(picked.getTime())) return { text: "", cls: "" };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (input.dataset.dateMeta === "age") {
    let months =
      (today.getFullYear() - picked.getFullYear()) * 12 +
      (today.getMonth() - picked.getMonth());
    if (today.getDate() < picked.getDate()) months--;
    if (months < 0) return { text: "Future date", cls: "is-future" };
    const yrs = Math.floor(months / 12);
    const mo = months % 12;
    const text =
      yrs === 0
        ? `${mo} mo`
        : `Age ${yrs} yr${yrs > 1 ? "s" : ""}${mo ? ` ${mo} mo` : ""}`;
    return { text, cls: "is-past" };
  }

  const days = Math.round((picked - today) / 86400000);
  if (days === 0) return { text: "Today", cls: "is-today" };
  if (days === 1) return { text: "Tomorrow", cls: "is-future" };
  if (days === -1) return { text: "Yesterday", cls: "is-past" };
  return days > 0
    ? { text: `In ${days} days`, cls: "is-future" }
    : { text: `${-days} days ago`, cls: "is-past" };
}

function updateDateFieldMeta(input) {
  const meta = input.parentElement?.querySelector(".date-field__meta");
  if (!meta) return;
  const { text, cls } = dateFieldMeta(input);
  meta.textContent = text;
  meta.className = `date-field__meta ${cls}`.trim();
  input.parentElement.classList.toggle("has-value", !!input.value);
}

function enhanceDateInput(input) {
  if (!input || input.dataset.dateEnhanced) return;
  input.dataset.dateEnhanced = "1";

  const wrap = document.createElement("span");
  wrap.className = "date-field";
  input.parentNode.insertBefore(wrap, input);

  const icon = document.createElement("span");
  icon.className = "date-field__icon";
  icon.innerHTML = DATE_FIELD_ICON;

  const meta = document.createElement("span");
  meta.className = "date-field__meta";
  meta.setAttribute("aria-hidden", "true");

  wrap.append(icon, input, meta);

  // iOS Safari leaves an empty date field blank, where other browsers show
  // dd-mm-yyyy: draw the same hint there
  const isIOS =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) {
    const hint = document.createElement("span");
    hint.className = "date-field__hint";
    hint.setAttribute("aria-hidden", "true");
    hint.textContent = "dd-mm-yyyy";
    wrap.appendChild(hint);
  }

  // The screens clear the field with input.value = "" (no event fires), so
  // the chip listens to the value itself
  const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  Object.defineProperty(input, "value", {
    configurable: true,
    get() {
      return proto.get.call(this);
    },
    set(v) {
      proto.set.call(this, v);
      updateDateFieldMeta(this);
    },
  });

  input.addEventListener("input", () => updateDateFieldMeta(input));
  input.addEventListener("change", () => updateDateFieldMeta(input));
  input.form?.addEventListener("reset", () =>
    setTimeout(() => updateDateFieldMeta(input)),
  );

  // Chrome / Edge / Safari: the invisible calendar button covers the field
  // (CSS). Browsers without it (Firefox) open the picker from here.
  const coversField = /Chrome|Safari/.test(navigator.userAgent) &&
    !/Firefox|FxiOS/.test(navigator.userAgent);
  const openPicker = () => {
    if (input.disabled || input.readOnly) return;
    try {
      input.showPicker?.();
    } catch {}
  };
  if (!coversField) input.addEventListener("click", openPicker);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  });

  updateDateFieldMeta(input);
}

function enhanceDateInputs(root = document) {
  root.querySelectorAll?.('input[type="date"]').forEach(enhanceDateInput);
}

(function watchDateInputs() {
  const start = () => {
    enhanceDateInputs();
    new MutationObserver((mutations) => {
      for (const m of mutations)
        m.addedNodes.forEach((node) => {
          if (node.nodeType !== 1) return;
          if (node.matches?.('input[type="date"]')) enhanceDateInput(node);
          else enhanceDateInputs(node);
        });
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start);
  else start();
})();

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

  // Header: signed-in user on the menus, screen name and Back inside a screen
  if (typeof updateHeaderUser === "function") updateHeaderUser(divId);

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

  const thead = document.createElement("thead");
  thead.id = "confirmationGridTHead";
  thead.classList.add("table-header");
  const headerRow = document.createElement("tr");

  // Add table headers dynamically from columnNames array
  columnNames.forEach((column) => {
    const th = document.createElement("th");
    th.textContent = column.displayName; // Use displayName for the header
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

// The grid screens build their heading and table on every open. Without this
// each visit stacked another copy (with the same ids) above the buttons.
function CLEAR_GENERATED_GRIDS(popup) {
  popup
    .querySelectorAll(
      ':scope > [id*="GridStatusText_"], :scope > [id*="GridContainer_"]',
    )
    .forEach((el) => el.remove());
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
    // A date field sits inside its .date-field wrapper: its label is the
    // wrapper's sibling
    const labelAnchor = el.closest(".date-field") || el;
    const label =
      labelAnchor.previousElementSibling &&
      labelAnchor.previousElementSibling.tagName === "LABEL"
        ? labelAnchor.previousElementSibling.innerText
        : el.id;

    // The attribute, not el.type: a browser without a date picker reports
    // "text", and the name clean-up below would then wipe the date
    const declaredType = (el.getAttribute("type") || el.type).toLowerCase();

    if (el.tagName === "INPUT" && declaredType === "date") {
      gridData.push({
        field: label,
        value: convertDate(el.value),
      });
      processed.add(el.id);
      return;
    }

    if (
      el.tagName === "INPUT" &&
      declaredType === "text" &&
      el.getAttribute("inputmode") !== "numeric"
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
