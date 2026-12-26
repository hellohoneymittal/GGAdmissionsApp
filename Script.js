const STATUS_CONSTANT = {
  New: "New",
  Schedule: "Schedule",
  UploadMarks: "Test Pending",
  BGC: "Spiritual Check Pending",
  Rejected: "Rejected",
  FinancePending: "Finance Stage Pending",
  SpiritualDevPending: "Spiritual Development Pending",
  AdmissionPending: "Admission Pending",
  Fail: "FAIL",
  Completed: "Completed",
};

const ADMIN_ROLES = {
  Super: "superadmin",
  Finance: "financeadmin",
  Admission: "admissionadmin",
  Exam: "examadmin",
};

const classNames = [
  "Sri Keshava Level 2",
  "Sri Keshava Level 3",
  "Sri Keshava Level 4",
  "Sri Narayana",
  "Sri Madhava",
  "Sri Govinda",
  "Sri Vishnu",
  "Sri Madhusudana",
  "Sri Trivikrama",
  "Sri Vamana",
  "Sri Sridhara",
  "Sri Hrishikesha",
  "Sri Padmanabha",
];

const skipTestClasses = ["Sri Keshava Level 1", "Sri Keshava Level 2"];

const fixedSubjects = ["Maths", "English"];

const hostelEligibleClass = "Sri Vishnu";
const testSlotThreshold = 25;
const testDateMinDays = 3;
const testDateMaxDays = 60;

let selectedUser = "";
let selectedRole = "";
let spiritualProgressDisabled = true;
let userDetails = {};
let testSlotsArr = [];
let testSlotMap = {};
let testDatesMap = {};
let testDatesClassMap = {};
let testDatesArr = [];

const floatingSubjects = {
  EVS: ["Sri Keshava Level 3", "Sri Keshava Level 4"],
  Hindi: [
    "Sri Narayana",
    "Sri Madhava",
    "Sri Govinda",
    "Sri Vishnu",
    "Sri Madhusudana",
    "Sri Trivikrama",
  ],
  "Hindi Reading": [
    "Sri Narayana",
    "Sri Madhava",
    "Sri Govinda",
    "Sri Vishnu",
    "Sri Madhusudana",
    "Sri Trivikrama",
  ],
  "English Reading": [
    "Sri Narayana",
    "Sri Madhava",
    "Sri Govinda",
    "Sri Vishnu",
    "Sri Madhusudana",
    "Sri Trivikrama",
    "Sri Vamana",
    "Sri Sridhara",
    "Sri Hrishikesha",
  ],
  "Maths Oral": [
    "Sri Narayana",
    "Sri Madhava",
    "Sri Govinda",
    "Sri Vishnu",
    "Sri Madhusudana",
    "Sri Trivikrama",
    "Sri Vamana",
    "Sri Sridhara",
    "Sri Hrishikesha",
  ],
  Science: ["Sri Vamana", "Sri Sridhara", "Sri Hrishikesha"],
};

function updateCheckboxSubmitState() {
  const checkboxes = document
    .getElementById("checklistContainer")
    .querySelectorAll("input[type='checkbox']");

  // Enable only if ALL are checked AND at least one exists
  document.getElementById("approveSubmitButton").disabled = !(
    checkboxes.length > 0 && [...checkboxes].every((cb) => cb.checked)
  );
}

function updateRadioState() {
  const gender = document.getElementById("g1").checked
    ? "Male"
    : document.getElementById("g2").checked
      ? "Female"
      : "NA";
  const desiredClass = classNames.indexOf(
    document.getElementById("desiredClass").value,
  );
  const shouldEnable =
    gender === "Male" &&
    desiredClass >= classNames.indexOf(hostelEligibleClass);

  document
    .getElementById("registrationContainer")
    .querySelectorAll('input[name="hostel"]')
    .forEach((r) => {
      r.disabled = !shouldEnable;
    });

  // if disabling → reset to No
  if (!shouldEnable) {
    document.querySelector('input[name="hostel"][value="No"]').checked = true;
  }
}

function addDatesToDropdown(parentId) {
  const select = document.getElementById(parentId);

  select.innerHTML = "";

  // Adding default option
  const defoption = document.createElement("option");

  defoption.value = "";
  defoption.textContent =
    testSlotsArr.length == 0 ? "-- No Available Dates --" : "-- Select Date --";

  select.appendChild(defoption);

  for (let i = 0; i < testSlotsArr.length; i++) {
    const option = document.createElement("option");
    const value = testSlotsArr[i];

    option.value = value.split(" - ")[0];
    option.textContent = `${value.split(" - ")[0]} - ${testSlotMap[value.split(" - ")[0]]} Slots`;

    select.appendChild(option);
  }
}

function getDateYearsAgo(months) {
  const d = new Date();
  d.setMonth(d.getMonth() - months);

  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());

  return d.toISOString().split("T")[0];
}

async function resetFormFields() {
  document.querySelectorAll("form").forEach((form) => form.reset());
  document.querySelectorAll(".error").forEach((el) => {
    el.innerHTML = "";
  });
  document.querySelectorAll('input[name="spiritual"]').forEach((input) => {
    document.getElementById(input.name + "Wrapper").style.display = "none";
  });
  document.querySelectorAll('[id$="retestHidden"]').forEach((input) => {
    input.style.display = "none";
  });

  document
    .getElementById("registrationContainer")
    .querySelectorAll('input[name="hostel"]')
    .forEach((r) => {
      r.disabled = true;
    });
  document.querySelector('input[name="hostel"][value="No"]').checked = true;

  let retCode = await getTestDates();

  if (retCode === 1) addDatesToDropdown("preferredDate");
}

function resetFormGenData(moveAway = 0) {
  if (moveAway == 0)
    SHOW_CONFIRMATION_POPUP("Do you want to reset form?", resetFormFields);
  else {
    resetFormFields();
    moveAway == 1 ? goHome() : SHOW_SPECIFIC_DIV("uploadMarksGridPopup");
  }
}

function goHome() {
  SHOW_SPECIFIC_DIV("mainContainer");
}

function convertName(input) {
  return input
    .replace(/[^a-zA-Z\s]/g, "") // remove numbers/symbols
    .replace(/\s+/g, " ") // remove extra spaces
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function isInsideDisplayNone(input) {
  let el = input;

  while (el) {
    if (window.getComputedStyle(el).display === "none") {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

async function saveNewRegistration() {
  // Get values from all input fields
  const studentName = document.getElementById("studentName").value;
  const dob = document.getElementById("dob").value;
  const gender = document.getElementById("g1").checked ? "Male" : "Female";
  const hostel = document.getElementById("hostelYes").checked ? "Yes" : "No";
  const prevSchool = document.getElementById("schoolName").value;
  const desiredClass = document.getElementById("desiredClass").value;
  const preferredDate = document.getElementById("preferredDate").value;
  const studentAdhar = document.getElementById("sadhar").value;
  const password = generatePassword(studentName);
  const pen = document.getElementById("pen").value;
  const address = document.getElementById("address").value;
  const fatherName = document.getElementById("fatherName").value;
  const fatherMobile = document.getElementById("mobileFather").value;
  const fatherAdhar = document.getElementById("fadhar").value;
  const fatherOccupation = document.getElementById("fatherOccupation").value;
  const motherName = document.getElementById("motherName").value;
  const motherMobile = document.getElementById("mobileMother").value;
  const motherAdhar = document.getElementById("madhar").value;
  const email = document.getElementById("email").value;
  const mentorName = document.getElementById("mentorName").value;
  const templeName = document.getElementById("templeName").value;
  const mobileMentor = document.getElementById("mobileMentor").value;

  const formData = {
    studentName: studentName,
    dob: dob,
    gender: gender,
    hostel: hostel,
    prevSchool: prevSchool,
    desiredClass: desiredClass,
    studentAdhar: studentAdhar,
    pen: pen,
    fatherName: fatherName,
    fatherMobile: fatherMobile,
    fatherAdhar: fatherAdhar,
    fatherOccupaton: fatherOccupation,
    motherName: motherName,
    motherAdhar: motherAdhar,
    motherMobile: motherMobile,
    address: address,
    email: email,
    mentorName: mentorName,
    password: password,
    mobileMentor: mobileMentor,
    templeName: templeName,
    preferredDate: preferredDate,
  };

  // Log values to the console
  const response = await CALL_API(API_TYPE_CONSTANT.REGISTER, formData);

  if (response) {
    if (response.data.includes("Found")) {
      SHOW_ERROR_POPUP(response.data);
    } else {
      if (response.data.includes("ERR: ")) SHOW_ERROR_POPUP(response.data);
      else {
        SHOW_SUCCESS_POPUP(response.data);
        goHome();
      }
    }
  } else SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
}

function backToBlankForm(id) {
  resetFormFields();
  SHOW_SPECIFIC_DIV(id);
}

// Adding code for expanding admission tracker

async function getTestDates() {
  let retCode = -1;
  testSlotsArr = [];
  testSlotMap = {};
  let i;
  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_TEST_DATES,
    testSlotThreshold,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return retCode;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return retCode;
  }

  if (outputData.data) {
    for (i = 0; i < outputData.data.length; i++) {
      testSlotsArr.push(outputData.data[i]);
      testSlotMap[outputData.data[i].split(" - ")[0]] = Number(
        outputData.data[i].split(" - ")[1],
      );
    }
    return 1;
  }
}

async function submitPass() {
  let password = GetControlValue("passworTxtBox");
  const errorDiv = document.getElementById("inputPasswordError");
  errorDiv.innerHTML = "";

  if (password) {
    password = password.trim();
    inputPassword = password;
    const outputData = await CALL_API(
      API_TYPE_CONSTANT.GET_USER_BY_PASSWORD,
      password,
    );
    if (outputData.data) {
      selectedUser = outputData.data.loggedInAs;
      selectedRole = outputData.data.role;
      userDetails = outputData.data.userData[1];
    } else {
      errorDiv.innerHTML = "Invalid password / student's Aadhaar number!";
      return;
    }
  } else {
    errorDiv.innerHTML =
      "Please enter your password / student's Aadhaar number!";
    return false;
  }

  setUserNameOnFrontScreen(
    selectedUser,
    selectedRole.includes("admin") ? "admin" : selectedRole,
  );
  const dateManagerButton = document.getElementById(
    "manageAdmissionDatesButton",
  );
  if (dateManagerButton) {
    dateManagerButton.style.display = [
      ADMIN_ROLES.Admission,
      ADMIN_ROLES.Exam,
      ADMIN_ROLES.Super,
    ].includes(selectedRole)
      ? "block"
      : "none";
  }

  if (selectedRole.includes("admin")) SHOW_SPECIFIC_DIV("adminMenuPopup");
  else if (selectedRole == "user") {
    spiritualProgressDisabled = !(userDetails["Spiritual Row"] != "");
    document.getElementById("userSpiritualBtn").disabled =
      spiritualProgressDisabled;
    SHOW_SPECIFIC_DIV("userMenuPopup");
  }
}

function setUserNameOnFrontScreen(devName, id_suffix) {
  const loginUserDiv = document.getElementById(
    "login-user-name-div_" + id_suffix,
  );
  const loginUserLabel = document.getElementById(
    "login-user-name-lbl_" + id_suffix,
  );

  if (devName) {
    loginUserDiv.style.display = "block";
    loginUserLabel.innerHTML = `<strong>${devName}</strong>`;
  } else {
    loginUserDiv.style.display = "none";
    loginUserLabel.innerHTML = `<strong>${devName}</strong>`;
  }
}

async function openNewRegistrationWindow() {
  let authRoles = [ADMIN_ROLES.Admission, ADMIN_ROLES.Exam, ADMIN_ROLES.Super];
  let columnNames = [
    "Student Name",
    "Father's Name",
    "Father's Contact Number",
    "Eligible for Class",
  ];
  let inputColumnsForView = [
    "Unique ID",
    "Registration Date",
    "Current Stage",
    "Test Date",
    "Student Name",
    "Student's Aadhar Number",
    "Student's DOB",
    "Student's Age",
    "Father's Name",
    "Father's Contact Number",
    "Mother's Name",
    "Mother's Contact Number",
    "Email",
    "Desired Class",
    "Eligible for Class",
    "Hostel Required",
    "Spiritual Mentor's Name",
    "Spiritual Mentor's Contact",
    "ISKCON Temple",
  ];
  let extraColumns = ["Action"];
  const parent_popup = document.getElementById("newUsersGridPopup");
  const popup = document.getElementById("newUsersGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = STATUS_CONSTANT.New;
  const numGrids = 1;
  let i, j;
  let chklistItemMap = [
    {
      id: "basicInterview",
      label: "Basic interview completed",
      checked: false,
    },
    { id: "feeReceived", label: "Entrance fee paid", checked: false },
  ];

  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return;
  }

  if (outputData && Object.keys(outputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  // Opening the screen again: drop the tables built last time
  CLEAR_GENERATED_GRIDS(popup);

  for (i = 0; i < numGrids; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}GridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}GridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}GridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}GridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}GridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      inputType,
      `New Registrations`,
      columnNames,
      outputData.data,
      i,
    );
    let gridHeaderRow = document.getElementById(`${inputType}GridTHRow_${i}`);

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${inputType}GridTRow_${i}_${j}`);

      // Create ONE td
      const actionTd = document.createElement("td");

      // container inside td
      const cellDiv = document.createElement("div");
      cellDiv.style.display = "flex";
      cellDiv.style.flexDirection = "column"; // ⭐ stack vertically
      cellDiv.style.gap = "6px"; // spacing

      // View button
      const viewdBtn = document.createElement("button");
      viewdBtn.className = "yellow";
      viewdBtn.textContent = "View";

      // Approve button
      const approveBtn = document.createElement("button");
      approveBtn.className = "green";
      approveBtn.textContent = "Approve";

      // Reject button
      const rejectBtn = document.createElement("button");
      rejectBtn.className = "red";
      rejectBtn.textContent = "Cancel";

      approveBtn.addEventListener("click", () => {
        authRoles.includes(selectedRole)
          ? approveStudent(
              row.dataset.name.split("_")[1],
              row.dataset.name.split("_")[2],
              parent_popup.id,
              row,
              `Approving the candidature for: ${row.dataset.name.split("_")[2]}`,
              "Candidature approved after basic checks!",
              STATUS_CONSTANT.UploadMarks,
              chklistItemMap,
            )
          : unauthPopup();
      });

      rejectBtn.addEventListener("click", () => {
        authRoles.includes(selectedRole)
          ? rejectStudent(
              row.dataset.name.split("_")[1],
              row.dataset.name.split("_")[2],
              parent_popup.id,
              row,
              "Reason for Cancellation",
              "Cancelled",
            )
          : unauthPopup();
      });

      viewdBtn.addEventListener("click", () => {
        const result = buildFieldValueGridMap(
          row.dataset.name.split("_")[1],
          outputData.data,
          inputColumnsForView,
        );
        const gridData = result.gridData;
        const columns = result.columns;

        SHOW_CONFIRMATION_GRID_POPUP(
          gridData,
          columns,
          CLOSE_CONFIRMATION_GRID_POPUP,
          "Ok",
          "Back",
          "Student Details",
        );
      });

      // Append buttons to div
      cellDiv.append(viewdBtn, approveBtn, rejectBtn);

      // Append div to td
      actionTd.appendChild(cellDiv);

      // Append td to row
      row.appendChild(actionTd);
    }
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function openCompletedRegistrationWindow() {
  let authRoles = [ADMIN_ROLES.Admission, ADMIN_ROLES.Exam, ADMIN_ROLES.Super];
  let columnNames = [
    "Student Name",
    "Father's Name",
    "Father's Contact Number",
    "Date of Admission",
    "Admission Number",
    "Admitted to Class",
    "Student Password",
  ];
  let inputColumnsForView = [
    "Unique ID",
    "Registration Date",
    "Test Date",
    "Student Name",
    "Student's Aadhar Number",
    "Student's DOB",
    "Student's Age",
    "Father's Name",
    "Father's Contact Number",
    "Mother's Name",
    "Mother's Contact Number",
    "Email",
    "Desired Class",
    "Date of Admission",
    "Admission Number",
    "Admitted to Class",
    "Student Password",
    "Hostel Required",
    "Spiritual Mentor's Name",
    "Spiritual Mentor's Contact",
    "ISKCON Temple",
  ];
  let extraColumns = ["Action"];
  const parent_popup = document.getElementById("admittedGridPopup");
  const popup = document.getElementById("admittedGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = STATUS_CONSTANT.Completed;
  const numGrids = 1;
  let i, j;

  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return;
  }

  if (outputData && Object.keys(outputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  // Opening the screen again: drop the tables built last time
  CLEAR_GENERATED_GRIDS(popup);

  for (i = 0; i < numGrids; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}GridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}GridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}GridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}GridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}GridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      inputType,
      `Admitted Students (${Object.keys(outputData.data).length})`,
      columnNames,
      outputData.data,
      i,
    );
    let gridHeaderRow = document.getElementById(`${inputType}GridTHRow_${i}`);

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${inputType}GridTRow_${i}_${j}`);

      // Create ONE td
      const actionTd = document.createElement("td");

      // container inside td
      const cellDiv = document.createElement("div");
      cellDiv.style.display = "flex";
      cellDiv.style.flexDirection = "column"; // ⭐ stack vertically
      cellDiv.style.gap = "6px"; // spacing

      // View button
      const viewdBtn = document.createElement("button");
      viewdBtn.className = "yellow";
      viewdBtn.textContent = "View";

      viewdBtn.addEventListener("click", () => {
        const result = buildFieldValueGridMap(
          row.dataset.name.split("_")[1],
          outputData.data,
          inputColumnsForView,
        );
        const gridData = result.gridData;
        const columns = result.columns;

        SHOW_CONFIRMATION_GRID_POPUP(
          gridData,
          columns,
          CLOSE_CONFIRMATION_GRID_POPUP,
          "Ok",
          "Back",
          "Student Details",
        );
      });

      // Append buttons to div
      cellDiv.append(viewdBtn);

      // Append div to td
      actionTd.appendChild(cellDiv);

      // Append td to row
      row.appendChild(actionTd);
    }
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function openFinanceWindow() {
  let authRoles = [ADMIN_ROLES.Finance, ADMIN_ROLES.Super];
  let columnNames = [
    "Student Name",
    "Father's Name",
    "Father's Contact Number",
    "Eligible for Class",
  ];
  let inputColumnsForView = [
    "Unique ID",
    "Registration Date",
    "Current Stage",
    "Test Date",
    "Student Name",
    "Student's Aadhar Number",
    "Student's DOB",
    "Student's Age",
    "Father's Name",
    "Father's Contact Number",
    "Mother's Name",
    "Mother's Contact Number",
    "Email",
    "Desired Class",
    "Eligible for Class",
    "Hostel Required",
    "Spiritual Mentor's Name",
    "Spiritual Mentor's Contact",
    "ISKCON Temple",
  ];
  let extraColumns = ["Action"];
  const parent_popup = document.getElementById("financeGridPopup");
  const popup = document.getElementById("financeGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = STATUS_CONSTANT.FinancePending;
  const numGrids = 1;
  let i, j;
  let chklistItemMap = [
    { id: "admissionFeeRcvd", label: "Admission Fee received", checked: false },
    {
      id: "docsReceived",
      label: "Documents received and verified",
      checked: false,
    },
  ];

  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return;
  }

  if (outputData && Object.keys(outputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  // Opening the screen again: drop the tables built last time
  CLEAR_GENERATED_GRIDS(popup);

  for (i = 0; i < numGrids; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}GridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}GridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}GridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}GridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}GridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      inputType,
      `Finance Approval Stage`,
      columnNames,
      outputData.data,
      i,
    );
    let gridHeaderRow = document.getElementById(`${inputType}GridTHRow_${i}`);

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${inputType}GridTRow_${i}_${j}`);

      // Create ONE td
      const actionTd = document.createElement("td");

      // container inside td
      const cellDiv = document.createElement("div");
      cellDiv.style.display = "flex";
      cellDiv.style.flexDirection = "column"; // ⭐ stack vertically
      cellDiv.style.gap = "6px"; // spacing

      // View button
      const viewdBtn = document.createElement("button");
      viewdBtn.className = "yellow";
      viewdBtn.textContent = "View";

      // Approve button
      const approveBtn = document.createElement("button");
      approveBtn.className = "green";
      approveBtn.textContent = "Approve";

      approveBtn.addEventListener("click", () => {
        authRoles.includes(selectedRole)
          ? approveStudent(
              row.dataset.name.split("_")[1],
              row.dataset.name.split("_")[2],
              parent_popup.id,
              row,
              `Approving the application for: ${row.dataset.name.split("_")[2]}`,
              "Admission approved upon fee receipt!",
              STATUS_CONSTANT.AdmissionPending,
              chklistItemMap,
            )
          : unauthPopup();
      });

      viewdBtn.addEventListener("click", () => {
        const result = buildFieldValueGridMap(
          row.dataset.name.split("_")[1],
          outputData.data,
          inputColumnsForView,
        );
        const gridData = result.gridData;
        const columns = result.columns;

        SHOW_CONFIRMATION_GRID_POPUP(
          gridData,
          columns,
          CLOSE_CONFIRMATION_GRID_POPUP,
          "Ok",
          "Back",
          "Student Details",
        );
      });

      // Append buttons to div
      cellDiv.append(viewdBtn, approveBtn);

      // Append div to td
      actionTd.appendChild(cellDiv);

      // Append td to row
      row.appendChild(actionTd);
    }
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function openApprovedRegistrationWindow() {
  let authRoles = [ADMIN_ROLES.Admission, ADMIN_ROLES.Exam, ADMIN_ROLES.Super];
  let columnNames = [
    "Current Stage",
    "Student Name",
    "Father's Name",
    "Father's Contact Number",
  ];
  let inputColumnsForView = [
    "Unique ID",
    "Registration Date",
    "Current Stage",
    "Test Date",
    "Student Name",
    "Student's Aadhar Number",
    "Student's DOB",
    "Student's Age",
    "Father's Name",
    "Father's Contact Number",
    "Mother's Name",
    "Mother's Contact Number",
    "Email",
    "Desired Class",
    "Eligible for Class",
    "Hostel Required",
    "Spiritual Mentor's Name",
    "Spiritual Mentor's Contact",
    "ISKCON Temple",
  ];
  let extraColumns = ["Action"];
  const parent_popup = document.getElementById("approvedUsersGridPopup");
  const popup = document.getElementById("approvedUsersGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = "All";
  const numGrids = 1;
  let i, j;
  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return;
  }

  if (outputData && Object.keys(outputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  // Opening the screen again: drop the tables built last time
  CLEAR_GENERATED_GRIDS(popup);

  for (i = 0; i < numGrids; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}GridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}GridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}GridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}GridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}GridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      inputType,
      `Approved Registrations`,
      columnNames,
      outputData.data,
      i,
    );
    let gridHeaderRow = document.getElementById(`${inputType}GridTHRow_${i}`);

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${inputType}GridTRow_${i}_${j}`);

      // Create ONE td
      const actionTd = document.createElement("td");

      // container inside td
      const cellDiv = document.createElement("div");
      cellDiv.style.display = "flex";
      cellDiv.style.flexDirection = "column"; // ⭐ stack vertically
      cellDiv.style.gap = "6px"; // spacing

      // View button
      const viewdBtn = document.createElement("button");
      viewdBtn.className = "yellow";
      viewdBtn.textContent = "View";

      // Reject button
      const rejectBtn = document.createElement("button");
      rejectBtn.className = "red";
      rejectBtn.textContent = "Cancel";

      rejectBtn.addEventListener("click", () => {
        authRoles.includes(selectedRole)
          ? rejectStudent(
              row.dataset.name.split("_")[1],
              row.dataset.name.split("_")[2],
              parent_popup.id,
              row,
              "Reason for Cancellation",
              "Cancelled",
            )
          : unauthPopup();
      });

      viewdBtn.addEventListener("click", () => {
        const result = buildFieldValueGridMap(
          row.dataset.name.split("_")[1],
          outputData.data,
          inputColumnsForView,
        );
        const gridData = result.gridData;
        const columns = result.columns;

        SHOW_CONFIRMATION_GRID_POPUP(
          gridData,
          columns,
          CLOSE_CONFIRMATION_GRID_POPUP,
          "Ok",
          "Back",
          "Student Details",
        );
      });

      // Append buttons to div
      cellDiv.append(viewdBtn, rejectBtn);

      // Append div to td
      actionTd.appendChild(cellDiv);

      // Append td to row
      row.appendChild(actionTd);
    }
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function assignTestDate(assignedDates) {
  const response = await CALL_API(API_TYPE_CONSTANT.ASSIGN_DATES, {
    assignMap: assignedDates,
    user: selectedUser,
  });

  if (response) {
    if (!response.data.includes("Done")) {
      SHOW_ERROR_POPUP(response.data);
    } else {
      SHOW_SUCCESS_POPUP(`Test Dates assigned Successfully!`);
      SHOW_SPECIFIC_DIV("adminMenuPopup");
    }
  } else SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
}

function rejectStudent(rowNum, studentName, id, rowTBR, placeholder, action) {
  // Show popup
  const backButton = document.getElementById("rejectBackButton");
  const submitButton = document.getElementById("rejectSubmitButton");
  const rejectReasonHeading = document.getElementById("rejectStatusText");
  rejectReasonHeading.textContent = `Please enter a valid reason for removing: ${studentName}`;
  const rejReason = document.getElementById("rejectReason");
  const rejReasonErr = document.getElementById("rejectReasonError");
  rejReason.value = "";
  rejReasonErr.innerHTML = "";
  rejReason.placeholder = placeholder;

  SHOW_SPECIFIC_DIV("rejectPopup");

  backButton.onclick = () => {
    HidePopup("rejectPopup");
    SHOW_SPECIFIC_DIV(id);
  };

  submitButton.onclick = async () => {
    const response = await CALL_API(API_TYPE_CONSTANT.UPDATE, {
      row: rowNum,
      user: selectedUser,
      comment: rejReason.value.trim(),
      action: action,
    });

    if (response) {
      if (!response.data.includes("Done")) {
        SHOW_ERROR_POPUP(response.data);
      } else {
        SHOW_SUCCESS_POPUP(`${studentName} Removed Successfully!`);
        rowTBR.remove();
        HidePopup("rejectPopup");
        SHOW_SPECIFIC_DIV(id);
      }
    } else SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
  };
}

function approveStudent(
  rowNum,
  studentName,
  id,
  rowTBR,
  header,
  comment,
  action,
  chklistItemMap,
) {
  // Show popup
  const backButton = document.getElementById("approveBackButton");
  const submitButton = document.getElementById("approveSubmitButton");
  const approveReasonHeading = document.getElementById("approveStatusText");
  approveReasonHeading.textContent = header;

  renderChecklist(chklistItemMap);
  submitButton.disabled = true;

  SHOW_SPECIFIC_DIV("approvePopup");

  backButton.onclick = () => {
    HidePopup("approvePopup");
    SHOW_SPECIFIC_DIV(id);
  };

  submitButton.onclick = async () => {
    const response = await CALL_API(API_TYPE_CONSTANT.UPDATE, {
      row: rowNum,
      user: selectedUser,
      comment: comment,
      action: action,
    });

    if (response) {
      if (!response.data.includes("Done")) {
        SHOW_ERROR_POPUP(response.data);
      } else {
        SHOW_SUCCESS_POPUP(`${studentName} Approved Successfully!`);
        rowTBR.remove();
        HidePopup("approvePopup");
        SHOW_SPECIFIC_DIV(id);
      }
    } else SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
  };
}

function renderChecklist(items) {
  const container = document.getElementById("checklistContainer");

  // Clear existing
  container.innerHTML = "";

  items.forEach((item) => {
    const wrapper = document.createElement("div");
    wrapper.className = "checkbox-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = item.id;
    checkbox.checked = !!item.checked;

    const label = document.createElement("label");
    label.htmlFor = item.id;
    label.textContent = item.label;

    wrapper.appendChild(checkbox);
    wrapper.appendChild(label);

    container.appendChild(wrapper);
  });
}

async function openScheduledTestsWindow() {
  const parent_popup = document.getElementById("pendingTestsSubGridPopup");
  const inputType = STATUS_CONSTANT.UploadMarks;
  let i;
  testDatesMap = {};
  testDatesArr = [];
  testDatesClassMap = {};

  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return;
  }

  if (outputData && Object.keys(outputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  await getTestDates();

  for (i in outputData.data) {
    if (testDatesMap[outputData.data[i]["Test Date"]] == null) {
      testDatesArr.push(outputData.data[i]["Test Date"]);
      testDatesMap[outputData.data[i]["Test Date"]] = {};
      testDatesClassMap[outputData.data[i]["Test Date"]] = {};
    }
    testDatesMap[outputData.data[i]["Test Date"]][i] = outputData.data[i];

    if (
      testDatesClassMap[outputData.data[i]["Test Date"]][
        outputData.data[i]["Eligible for Class"]
      ] == null
    )
      testDatesClassMap[outputData.data[i]["Test Date"]][
        outputData.data[i]["Eligible for Class"]
      ] = {
        "Class Name": outputData.data[i]["Eligible for Class"],
        "New Tests": 0,
        "Repeat Tests": 0,
      };

    if (
      testDatesMap[outputData.data[i]["Test Date"]][i]["Test Marks"] != "" &&
      testDatesMap[outputData.data[i]["Test Date"]][i]["Desired Class"] ==
        testDatesMap[outputData.data[i]["Test Date"]][i]["Eligible for Class"]
    ) {
      testDatesMap[outputData.data[i]["Test Date"]][i]["red"] = 1;
      testDatesClassMap[outputData.data[i]["Test Date"]][
        outputData.data[i]["Eligible for Class"]
      ]["Repeat Tests"] += 1;
    } else
      testDatesClassMap[outputData.data[i]["Test Date"]][
        outputData.data[i]["Eligible for Class"]
      ]["New Tests"] += 1;
  }

  testDatesArr.sort((a, b) => {
    if (a === "Unscheduled") return -1;
    if (b === "Unscheduled") return 1;

    return a.localeCompare(b);
  });

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

function openStudentScheduledTestsWindow() {
  let authRoles = [ADMIN_ROLES.Admission, ADMIN_ROLES.Exam, ADMIN_ROLES.Super];
  let columnNames = ["Student Name", "Eligible for Class"];
  let extraColumns = ["Test Date"];
  const parent_popup = document.getElementById("pendingStudentTestsGridPopup");
  const popup = document.getElementById("pendingStudentTestsGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = STATUS_CONSTANT.UploadMarks;
  let i, j;
  let assignedDates = new Map();
  let assignedDatesData = [];
  let assignedDatesDataIndex = {};
  let submitButton = document.getElementById("pendingStudentTestsSubmitBtn");

  //Removing all elements or cleanup
  const heading = popup.querySelector(".heading");

  let current = heading.nextElementSibling;

  while (current && current !== buttonRow) {
    const next = current.nextElementSibling;
    current.remove();
    current = next;
  }

  for (i = 0; i < testDatesArr.length; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}StudentGridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}StudentGridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}StudentGridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}StudentGridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}StudentGridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      `${inputType}Student`,
      (testDatesArr[i] == "Unscheduled"
        ? "Unscheduled"
        : `Test Date: ${convertDate(testDatesArr[i])}`) +
        ` (${Object.keys(testDatesMap[testDatesArr[i]]).length})`,
      columnNames,
      testDatesMap[testDatesArr[i]],
      i,
    );
    let gridHeaderRow = document.getElementById(
      `${inputType}StudentGridTHRow_${i}`,
    );

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(
        `${inputType}StudentGridTRow_${i}_${j}`,
      );

      //Add test date
      const datetd = document.createElement("td");

      // Create date input
      const dateInput = document.createElement("select");

      // Optional → attach user id
      dateInput.id = `${inputType}StudentTestDate_${i}_${j}_${row.dataset.name.split("_")[1]}`;

      // Listen for change
      dateInput.addEventListener("change", (e) => {
        if (!authRoles.includes(selectedRole)) return;

        const parts = row.dataset.name?.split("_") || [];
        const key = parts[1];
        const selectedDate = e.target.value;

        if (selectedDate === "") {
          if (assignedDates[key] !== null) delete assignedDates[key];

          // Remove from assignedDatesData if exists
          if (assignedDatesDataIndex[key] !== null) {
            const removeIndex = assignedDatesDataIndex[key];

            // Remove item from array
            assignedDatesData.splice(removeIndex, 1);

            // Remove index entry
            delete assignedDatesDataIndex[key];

            // Rebuild index map because array shifted
            Object.keys(assignedDatesDataIndex).forEach((k) => {
              if (assignedDatesDataIndex[k] > removeIndex) {
                assignedDatesDataIndex[k]--;
              }
            });
          }
        } else {
          assignedDates[row.dataset.name.split("_")[1]] = selectedDate;

          if (assignedDatesDataIndex[key] == null) {
            assignedDatesDataIndex[key] = assignedDatesData.length;
            assignedDatesData.push({});
          }

          assignedDatesData[assignedDatesDataIndex[key]] = {
            sname: row.dataset.name.split("_")[2],
            testDate: selectedDate,
          };
        }

        submitButton.disabled = false;
      });

      const dateErrorDiv = document.createElement("div");
      dateErrorDiv.classList.add("error");
      dateErrorDiv.id = `${inputType}StudentTestDate_${i}_${j}_${row.dataset.name.split("_")[1]}Error`;

      datetd.appendChild(dateInput);
      datetd.appendChild(dateErrorDiv);
      row.appendChild(datetd);
      addDatesToDropdown(dateInput.id);
    }
  }

  submitButton.onclick = () => {
    const columns = [
      {
        displayName: "Student Name",
        actualName: "sname",
      },
      {
        displayName: "Test Date",
        actualName: "testDate",
      },
    ];

    if (Object.keys(assignedDates).length > 0)
      SHOW_CONFIRMATION_GRID_POPUP(
        assignedDatesData,
        columns,
        () => assignTestDate(assignedDates),
        "Submit",
        "Edit",
        "Verify Details!",
      );
    else SHOW_INFO_POPUP("Select at least one entry to edit.");
  };

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

function openClassScheduledTestsWindow() {
  let columnNames = ["Class Name", "New Tests", "Repeat Tests"];
  const parent_popup = document.getElementById("pendingClassTestsGridPopup");
  const popup = document.getElementById("pendingClassTestsGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = STATUS_CONSTANT.UploadMarks;
  let i;

  //Removing all elements or cleanup
  const heading = popup.querySelector(".heading");

  let current = heading.nextElementSibling;

  while (current && current !== buttonRow) {
    const next = current.nextElementSibling;
    current.remove();
    current = next;
  }

  for (i = 0; i < testDatesArr.length; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}ClassGridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}ClassGridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}ClassGridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}ClassGridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}ClassGridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    populateActionGrid(
      `${inputType}Class`,
      (testDatesArr[i] == "Unscheduled"
        ? "Unscheduled"
        : `Test Date: ${convertDate(testDatesArr[i])}`) +
        ` (${Object.keys(testDatesMap[testDatesArr[i]]).length})`,
      columnNames,
      testDatesClassMap[testDatesArr[i]],
      i,
    );
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function openUploadMarksWindow() {
  let authRoles = [ADMIN_ROLES.Exam, ADMIN_ROLES.Super];

  if (!authRoles.includes(selectedRole)) {
    unauthPopup();
    return;
  }

  let columnNames = ["Student Name", "Eligible for Class"];
  let extraColumns = ["Action"];
  const parent_popup = document.getElementById("uploadMarksGridPopup");
  const popup = document.getElementById("uploadMarksGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = STATUS_CONSTANT.UploadMarks;
  let i, j;
  let testDatesMarksMap = {};
  let testDatesMarksArr = [];

  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (outputData?.status) {
    if (Object.keys(outputData.data).length == 0) {
      SHOW_INFO_POPUP("No tests pending!");
      return;
    }
  } else {
    SHOW_ERROR_POPUP(outputData.Err);
    return;
  }

  for (i in outputData.data) {
    if (
      outputData.data[i]["Test Date"] == "Unscheduled" ||
      new Date(outputData.data[i]["Test Date"]).getTime() > Date.now()
    )
      continue;

    if (testDatesMarksMap[outputData.data[i]["Test Date"]] == null) {
      testDatesMarksArr.push(outputData.data[i]["Test Date"]);
      testDatesMarksMap[outputData.data[i]["Test Date"]] = {};
    }
    testDatesMarksMap[outputData.data[i]["Test Date"]][i] = outputData.data[i];
  }

  testDatesMarksArr.sort();

  //Removing all elements or cleanup
  const heading = popup.querySelector(".heading");

  let current = heading.nextElementSibling;

  while (current && current !== buttonRow) {
    const next = current.nextElementSibling;
    current.remove();
    current = next;
  }

  for (i = 0; i < testDatesMarksArr.length; i++) {
    // Add Header element
    let dtStr = convertDate(testDatesMarksArr[i]);
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}GridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}GridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}GridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}GridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}GridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      inputType,
      `Test Date: ${dtStr}`,
      columnNames,
      testDatesMarksMap[testDatesMarksArr[i]],
      i,
    );
    let gridHeaderRow = document.getElementById(`${inputType}GridTHRow_${i}`);

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${inputType}GridTRow_${i}_${j}`);
      let desiredClass = row.cells[1].textContent;

      //Add marks button
      const marks = document.createElement("td");

      // Create button
      const marksBtn = document.createElement("button");
      if (!skipTestClasses.includes(desiredClass)) {
        marksBtn.className = "yellow";
        marksBtn.textContent = "Upload Marks";
      } else {
        marksBtn.className = "green";
        marksBtn.textContent = "Pass";
      }

      // Add click event (NEVER use inline onclick in modern JS)
      marksBtn.addEventListener("click", () => {
        if (skipTestClasses.includes(desiredClass))
          SHOW_CONFIRMATION_POPUP(
            `Are you sure to Pass the student: ${row.dataset.name.split("_")[2]}`,
            () =>
              uploadTestMarks(
                dtStr,
                row.dataset.name.split("_")[1],
                row.dataset.name.split("_")[2],
                parent_popup.id,
                row,
                desiredClass,
              ),
          );
        else
          uploadTestMarks(
            dtStr,
            row.dataset.name.split("_")[1],
            row.dataset.name.split("_")[2],
            parent_popup.id,
            row,
            desiredClass,
          );
      });

      // Append button inside td
      marks.appendChild(marksBtn);
      row.appendChild(marks);
    }
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function uploadTestMarks(
  testDt,
  rowNum,
  studentName,
  id,
  rowTBR,
  desiredClass,
) {
  if (skipTestClasses.includes(desiredClass)) {
    await uploadMarksAndProceed(
      testDt,
      "pass",
      rowNum,
      "NA",
      "",
      "",
      "NA",
      rowTBR,
      `Successfully passed the stage for: ${studentName}`,
    );
    return;
  }

  await getTestDates();

  let rejButton = document.getElementById("marksRejectBtn");
  let subButton = document.getElementById("marksApproveBtn");

  let subjects = [];
  let i;

  //Populating all subjects

  for (i = 0; i < fixedSubjects.length; i++) subjects.push(fixedSubjects[i]);

  for (i in floatingSubjects) {
    if (floatingSubjects[i].includes(desiredClass)) subjects.push(i);
  }

  subjects.sort();

  document.getElementById("uploadMarksHeading").textContent =
    `Marks for ${studentName} (${desiredClass})`;

  const form = document.getElementById("uploadMarksForm");
  form.replaceChildren();

  form.addEventListener("input", (e) => {
    const input = e.target;
    const errorDiv = document.getElementById(`${input.id}Error`);

    if (input.type === "number") {
      const val = Number(input.value);

      if (input.value === "") {
        errorDiv.textContent = "Please enter marks!";
        return;
      }

      if (val < 0 || val > 100) {
        errorDiv.textContent = "Marks must be between 0 and 100%";
        return;
      }

      errorDiv.textContent = "";
    }

    if (input.type === "textarea") {
      const val = Number(input.value);

      if (input.value === "" || input.value.length < 10) {
        errorDiv.textContent = "Please enter at least 10 characters!";
        return;
      }

      errorDiv.textContent = "";
    }
  });

  const fragment = document.createDocumentFragment();

  subjects.forEach((subject) => {
    const safeId = `${rowNum}_${subject.replace(/\s+/g, "_")}`;

    // Label
    const label = document.createElement("label");
    label.textContent = `${subject}`;
    label.setAttribute("for", safeId);
    label.classList.add("required");

    // Input
    const input = document.createElement("input");
    input.type = "number";
    input.id = safeId;
    input.name = safeId;
    input.min = "0";
    input.max = "100";
    input.step = "0.01";
    input.placeholder = "0-100%";

    // ⭐ ERROR DIV
    const errorDiv = document.createElement("div");
    errorDiv.classList.add("error");
    errorDiv.id = `${safeId}Error`;

    fragment.appendChild(label);
    fragment.appendChild(input);
    fragment.appendChild(errorDiv);
  });

  const labelComment = document.createElement("label");
  labelComment.textContent = `Comments`;
  labelComment.classList.add("required");

  const commentArea = document.createElement("textarea");
  commentArea.rows = 2;
  commentArea.minlength = 10;
  commentArea.required = true;
  commentArea.id = "commentArea";
  commentArea.placeholder = "Feedback/Rejection Comments";

  const texterrorDiv = document.createElement("div");
  texterrorDiv.classList.add("error");
  texterrorDiv.id = `commentAreaError`;

  fragment.appendChild(labelComment);
  fragment.appendChild(commentArea);
  fragment.appendChild(texterrorDiv);

  const radio = document.createElement("div");
  radio.classList.add("radio-group");

  const radiolabel = document.createElement("label");
  radiolabel.textContent = "Retest Required?";
  radiolabel.classList.add("required");
  radio.appendChild(radiolabel);

  const radioContent = document.createElement("div");
  radioContent.classList.add("radio-content");

  radioContent.appendChild(createRadio(`${rowNum}_retestYes`, "retest", "Yes"));

  radioContent.appendChild(createRadio(`${rowNum}_retestNo`, "retest", "No"));

  const radioErrorDiv = document.createElement("div");
  radioErrorDiv.classList.add("error");
  radioErrorDiv.id = `retestError`;

  radio.appendChild(radioContent);
  radio.appendChild(radioErrorDiv);

  fragment.appendChild(radio);

  const hidden = document.createElement("div");
  hidden.classList.add("scrollable-content");
  hidden.id = `${rowNum}_retestHidden`;
  hidden.style.display = "none";
  hidden.style.paddingLeft = "0";
  hidden.style.paddingRight = "0";

  const hiddenlabel = document.createElement("label");
  hiddenlabel.textContent = "Retest Date";
  hiddenlabel.classList.add("required");

  hidden.appendChild(hiddenlabel);

  //Add test date
  const dateInput = document.createElement("select");

  // Optional → attach user id
  dateInput.id = `${rowNum}_TestDate`;
  dateInput.required = true;

  // Listen for change
  dateInput.addEventListener("change", (e) => {
    if (!validateSelect(e.target)) return;
  });

  hidden.appendChild(dateInput);

  const dateErrorDiv = document.createElement("div");
  dateErrorDiv.classList.add("error");
  dateErrorDiv.id = `${rowNum}_TestDateError`;

  hidden.appendChild(dateErrorDiv);

  // Add radio for reducing class
  const hiddenRadio = document.createElement("div");
  hiddenRadio.classList.add("radio-group");

  const hiddenRadiolabel = document.createElement("label");
  hiddenRadiolabel.textContent = `Degrade Eligible Class to: ${classNames[classNames.indexOf(desiredClass) - 1]}`;
  hiddenRadiolabel.classList.add("required");
  hiddenRadio.appendChild(hiddenRadiolabel);

  const hiddenRadioContent = document.createElement("div");
  hiddenRadioContent.classList.add("radio-content");

  hiddenRadioContent.appendChild(
    createRadio(`${rowNum}_degradeYes`, "degrade", "Yes"),
  );

  hiddenRadioContent.appendChild(
    createRadio(`${rowNum}_degradeNo`, "degrade", "No"),
  );

  const hiddenRadioErrorDiv = document.createElement("div");
  hiddenRadioErrorDiv.classList.add("error");
  hiddenRadioErrorDiv.id = `degradeError`;

  hiddenRadioContent.addEventListener("change", (e) => {
    hiddenRadioErrorDiv.innerHTML = "";
  });

  hiddenRadio.appendChild(hiddenRadioContent);
  hiddenRadio.appendChild(hiddenRadioErrorDiv);

  hidden.appendChild(hiddenRadio);

  fragment.appendChild(hidden);

  radioContent.addEventListener("change", (e) => {
    if (e.target.name !== "retest") return;

    dateErrorDiv.innerHTML = "";
    radioErrorDiv.innerHTML = "";
    dateInput.value = "";
    hiddenRadioErrorDiv.innerHTML = "";

    form
      .querySelectorAll('input[name="degrade"]')
      .forEach((r) => (r.checked = false));

    if (e.target.value === "Yes") {
      hidden.style.display = "block";
    } else {
      hidden.style.display = "none";
    }
  });

  form.appendChild(fragment);
  addDatesToDropdown(dateInput.id);

  subButton.onclick = () => {
    let valid = validateAll(form.id);

    if (valid) {
      const result = buildFieldValueGrid(form.id);
      const gridData = result.gridData;
      const columns = result.columns;
      let marksStr = "";
      let retestDate = "";
      let feedback = "";
      let degradeClass = "";

      for (i = 0; i < gridData.length; i++) {
        if (gridData[i]["field"] == "Retest Date")
          retestDate = gridData[i]["value"];
        else if (
          !gridData[i]["field"].includes("Retest") &&
          !gridData[i]["field"].includes("Degrade")
        ) {
          if (gridData[i]["field"].includes("Comment"))
            feedback = gridData[i]["value"];
          else
            marksStr += `${gridData[i]["field"]} - ${gridData[i]["value"]}%\n`;
        } else if (
          gridData[i]["field"].includes("Degrade") &&
          gridData[i]["value"] == "Yes"
        )
          degradeClass = classNames[classNames.indexOf(desiredClass) - 1];
      }

      marksStr = marksStr.substring(0, marksStr.length - 1);

      SHOW_CONFIRMATION_GRID_POPUP(
        gridData,
        columns,
        () =>
          SHOW_CONFIRMATION_POPUP(
            "Are you sure you want to submit the form with given details!",
            () =>
              uploadMarksAndProceed(
                testDt,
                "pass",
                rowNum,
                marksStr,
                retestDate,
                degradeClass,
                feedback,
                rowTBR,
                `Successfully uploaded marks and Approved the stage for student: ${studentName}`,
              ),
          ),
        "Submit",
        "Edit",
        "Verify Details!",
      );
      return;
    }

    return valid;
  };

  rejButton.onclick = () => {
    form.querySelector('input[type="radio"][value="No"]').checked = true;
    dateErrorDiv.innerHTML = "";
    radioErrorDiv.innerHTML = "";
    dateInput.value = "";

    hidden.style.display = "none";

    let valid = validateAll(form.id);

    if (valid) {
      const result = buildFieldValueGrid(form.id);
      const gridData = result.gridData;
      const columns = result.columns;
      let marksStr = "";
      let rejectComment = "";
      for (i = 0; i < gridData.length; i++) {
        if (
          !gridData[i]["field"].includes("Retest") &&
          !gridData[i]["field"].includes("Degrade")
        ) {
          if (gridData[i]["field"].includes("Comment"))
            rejectComment = gridData[i]["value"];
          else
            marksStr += `${gridData[i]["field"]} - ${gridData[i]["value"]}%\n`;
        }
      }

      marksStr = marksStr.substring(0, marksStr.length - 1);

      SHOW_CONFIRMATION_GRID_POPUP(
        gridData,
        columns,
        () =>
          SHOW_CONFIRMATION_POPUP(
            "Are you sure you want to reject the student!",
            () =>
              uploadMarksAndProceed(
                testDt,
                "reject",
                rowNum,
                marksStr,
                "",
                "",
                rejectComment,
                rowTBR,
                `Successfully uploaded marks and Rejected the student: ${studentName}`,
              ),
          ),
        "Submit",
        "Edit",
        "Verify Details!",
      );
      return;
    }

    return valid;
  };

  SHOW_SPECIFIC_DIV("uploadMarksContainer");
}

function createRadio(id, name, text) {
  const wrapper = document.createElement("label");

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.id = id;
  radio.name = name;
  radio.value = text;

  wrapper.append(radio, text);

  return wrapper;
}

async function uploadMarksAndProceed(
  testDt,
  action,
  rowNum,
  inputMarks = "",
  retestDate = "",
  degradeClass = "",
  feedback = "",
  rowTBR,
  success_msg,
) {
  let formData = [
    testDt,
    rowNum,
    inputMarks,
    selectedUser,
    action == "pass"
      ? retestDate == ""
        ? STATUS_CONSTANT.BGC
        : STATUS_CONSTANT.UploadMarks
      : STATUS_CONSTANT.Fail,
    retestDate,
    degradeClass,
    feedback,
  ];

  const response = await CALL_API(API_TYPE_CONSTANT.UPLOAD_MARKS, formData);

  if (response) {
    if (!response.data.includes("Done")) SHOW_ERROR_POPUP(response.data);
    else {
      rowTBR.remove();
      SHOW_SUCCESS_POPUP(success_msg);
      if (inputMarks != "NA") SHOW_SPECIFIC_DIV("uploadMarksGridPopup");
    }
  } else SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);

  return;
}

function convertDate(input) {
  return new Date(input).toLocaleDateString("en-GB");
}

async function openBGCWindow() {
  let columnNames = ["Student Name", "Eligible for Class"];
  let authRoles = [ADMIN_ROLES.Admission, ADMIN_ROLES.Exam, ADMIN_ROLES.Super];

  if (!authRoles.includes(selectedRole)) {
    unauthPopup();
    return;
  }

  let extraColumns = ["Action"];
  let inputColumnsForView = [
    "Current Stage",
    "Student Name",
    "Student's Aadhar Number",
    "Father's Name",
    "Father's Contact Number",
    "Mother's Name",
    "Mother's Contact Number",
    "Eligible for Class",
    "Test Marks",
    "Comments",
    "Spiritual Mentor's Name",
    "Spiritual Mentor's Contact",
    "ISKCON Temple",
  ];
  const parent_popup = document.getElementById("spiritualBGCGridPopup");
  const popup = document.getElementById("spiritualBGCGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = `${STATUS_CONSTANT.BGC},${STATUS_CONSTANT.Fail}`;
  const numGrids = 1;
  let i, j;
  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return;
  }

  if (outputData && Object.keys(outputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  // Opening the screen again: drop the tables built last time
  CLEAR_GENERATED_GRIDS(popup);

  for (i = 0; i < numGrids; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}GridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}GridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}GridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}GridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}GridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      inputType,
      `Exam Results`,
      columnNames,
      outputData.data,
      i,
    );
    let gridHeaderRow = document.getElementById(`${inputType}GridTHRow_${i}`);

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${inputType}GridTRow_${i}_${j}`);

      // Create ONE td
      const actionTd = document.createElement("td");

      // container inside td
      const cellDiv = document.createElement("div");
      cellDiv.style.display = "flex";
      cellDiv.style.flexDirection = "column"; // ⭐ stack vertically
      cellDiv.style.gap = "6px"; // spacing

      // View button
      const viewdBtn = document.createElement("button");
      viewdBtn.className = "yellow";
      viewdBtn.textContent = "View";

      // Proceed button
      const proceedBtn = document.createElement("button");
      proceedBtn.className = "green";
      proceedBtn.textContent = "Proceed";

      proceedBtn.addEventListener("click", () => {
        if (outputData.data[row.dataset.name.split("_")[4]]["red"] == 1)
          updateDetails(
            row,
            `Have you discussed the result for: ${row.dataset.name.split("_")[2]} with parents?\n\nProceeding to REJECT the student!`,
            {
              row: row.dataset.name.split("_")[1],
              user: selectedUser,
              comment: "",
              action: STATUS_CONSTANT.Rejected,
            },
            row.dataset.name.split("_")[2],
          );
        else
          BGCQuestionnaire(
            row.dataset.name.split("_")[1],
            row.dataset.name.split("_")[2],
            parent_popup.id,
            row,
            row.dataset.name.split("_")[3],
          );
      });

      viewdBtn.addEventListener("click", () => {
        const result = buildFieldValueGridMap(
          row.dataset.name.split("_")[1],
          outputData.data,
          inputColumnsForView,
        );
        const gridData = result.gridData;
        const columns = result.columns;

        SHOW_CONFIRMATION_GRID_POPUP(
          gridData,
          columns,
          CLOSE_CONFIRMATION_GRID_POPUP,
          "Ok",
          "Back",
          "Student Details",
        );
      });

      // Append buttons to div
      cellDiv.append(viewdBtn, proceedBtn);

      // Append div to td
      actionTd.appendChild(cellDiv);

      // Append td to row
      row.appendChild(actionTd);
    }
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function openSpiritualProgressWindow() {
  let authRoles = [ADMIN_ROLES.Admission, ADMIN_ROLES.Exam, ADMIN_ROLES.Super];
  let columnNames = ["Student Name", "Eligible for Class"];
  let extraColumns = ["Action"];
  let inputColumnsForView = [
    "Student Name",
    "Student's Aadhar Number",
    "Father's Name",
    "Father's Contact Number",
    "Mother's Name",
    "Mother's Contact Number",
    "Eligible for Class",
    "Spiritual Mentor's Name",
    "Spiritual Mentor's Contact",
    "ISKCON Temple",
  ];
  const parent_popup = document.getElementById("spiritualDevGridPopup");
  const popup = document.getElementById("spiritualDevGridSubPopup");
  const buttonRow = popup.querySelector(".button-row");
  const inputType = STATUS_CONSTANT.SpiritualDevPending;
  const numGrids = 1;
  let i, j;
  const outputData = await CALL_API(
    API_TYPE_CONSTANT.GET_REGISTRATIONS,
    inputType,
  );

  if (typeof outputData?.data === "string") {
    SHOW_ERROR_POPUP(outputData.data);
    return;
  }

  if (outputData && Object.keys(outputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!outputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  // Opening the screen again: drop the tables built last time
  CLEAR_GENERATED_GRIDS(popup);

  for (i = 0; i < numGrids; i++) {
    // Add Header element
    const header = document.createElement("div");
    header.className = "heading";
    header.id = `${inputType}GridStatusText_${i}`;
    header.style.marginTop = "10px";
    popup.insertBefore(header, buttonRow);

    // Add Table

    const container = document.createElement("div");

    container.id = `${inputType}GridContainer_${i}`;

    container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    container.style.marginTop = "10px";

    // TABLE
    const table = document.createElement("table");
    table.id = `${inputType}GridTable_${i}`;

    // THEAD
    const thead = document.createElement("thead");
    thead.id = `${inputType}GridTHead_${i}`;
    thead.classList.add("table-header");

    // TBODY
    const tbody = document.createElement("tbody");
    tbody.id = `${inputType}GridTBody_${i}`;
    tbody.innerHTML = "";

    // Build hierarchy
    table.appendChild(thead);
    table.appendChild(tbody);

    container.appendChild(table);

    popup.insertBefore(container, buttonRow);

    let totalRows = populateActionGrid(
      inputType,
      `Spiritual Progress`,
      columnNames,
      outputData.data,
      i,
    );
    let gridHeaderRow = document.getElementById(`${inputType}GridTHRow_${i}`);

    extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${inputType}GridTRow_${i}_${j}`);

      // Create ONE td
      const actionTd = document.createElement("td");

      // container inside td
      const cellDiv = document.createElement("div");
      cellDiv.style.display = "flex";
      cellDiv.style.flexDirection = "column"; // ⭐ stack vertically
      cellDiv.style.gap = "6px"; // spacing

      // View Lecture MCQ button
      const viewdlectureBtn = document.createElement("button");
      viewdlectureBtn.className = "yellow";
      viewdlectureBtn.textContent = "View Lecture MCQ";

      // View Lecture MCQ button
      const viewdbookBtn = document.createElement("button");
      viewdbookBtn.className = "yellow";
      viewdbookBtn.textContent = "View Books MCQ";

      // Proceed button
      const proceedBtn = document.createElement("button");
      proceedBtn.className = "green";
      proceedBtn.textContent = "Approve";

      proceedBtn.addEventListener("click", () => {
        authRoles.includes(selectedRole)
          ? updateDetails(
              row,
              `Are you sure to Approve spiritual progress for parents of ${row.dataset.name.split("_")[2]}!`,
              {
                row: row.dataset.name.split("_")[1],
                user: selectedUser,
                comment: "Satisfied with spiritual progress of parents",
                action: STATUS_CONSTANT.FinancePending,
              },
              row.dataset.name.split("_")[2],
              "spiritualDevGridPopup",
            )
          : unauthPopup();
      });

      viewdlectureBtn.addEventListener("click", () => {
        populateMCQGrid(
          "Lecture",
          row.dataset.name.split("_")[1],
          row.dataset.name.split("_")[2],
        );
      });

      viewdbookBtn.addEventListener("click", () => {
        populateMCQGrid(
          "Book",
          row.dataset.name.split("_")[1],
          row.dataset.name.split("_")[2],
        );
      });

      // Append buttons to div
      cellDiv.append(viewdlectureBtn, viewdbookBtn, proceedBtn);

      // Append div to td
      actionTd.appendChild(cellDiv);

      // Append td to row
      row.appendChild(actionTd);
    }
  }

  // Show the parent popup
  SHOW_SPECIFIC_DIV(parent_popup.id);
}

async function populateMCQGrid(mcqType, rowNum, studentName) {
  const MCQMap = {};
  let i, j;
  const lectureoutputData = await CALL_API(API_TYPE_CONSTANT.GET_MCQ_STATUS, {
    type: mcqType,
    rowNum: rowNum,
  });

  if (typeof lectureoutputData?.data === "string") {
    SHOW_ERROR_POPUP(lectureoutputData.data);
    return;
  }

  if (lectureoutputData && Object.keys(lectureoutputData.data).length == 0) {
    SHOW_INFO_POPUP("No Entries Found!");
    return;
  }

  if (!lectureoutputData) {
    SHOW_ERROR_POPUP(ADMIN_FAILURE_MSG);
    return;
  }

  for (i in lectureoutputData.data) {
    if (
      lectureoutputData.data[i]["Score"].includes("Not") ||
      lectureoutputData.data[i]["Score"].includes("*")
    ) {
      if (MCQMap["Pending"] == null) MCQMap["Pending"] = {};
      MCQMap["Pending"][i] = lectureoutputData.data[i];
    } else {
      if (MCQMap["Completed"] == null) MCQMap["Completed"] = {};
      MCQMap["Completed"][i] = lectureoutputData.data[i];
    }
  }

  let inside_columnNames = ["Quiz Name", "Form Link", "Score"];
  let inside_extraColumns = [];
  const inside_parent_popup = document.getElementById(
    "spiritualDevMCQGridPopup",
  );
  const inside_popup = document.getElementById("spiritualDevMCQGridSubPopup");
  const inside_buttonRow = inside_popup.querySelector(".button-row");
  const inside_heading = document.getElementById("spiritualDevMCQHeading");
  const mcqStatusArr = ["Pending", "Completed"];

  let current = inside_heading.nextElementSibling;

  while (current && current !== inside_buttonRow) {
    const next = current.nextElementSibling;
    current.remove();
    current = next;
  }

  inside_heading.textContent = `${mcqType} MCQ Status for ${studentName}`;

  for (i = 0; i < mcqStatusArr.length; i++) {
    // Add Header element
    const uniqueKey = mcqType + mcqStatusArr[i];
    const inside_header = document.createElement("div");
    inside_header.className = "heading";
    inside_header.id = `${uniqueKey}GridStatusText_${i}`;
    inside_header.style.marginTop = "10px";
    inside_popup.insertBefore(inside_header, inside_buttonRow);

    // Add Table

    const inside_container = document.createElement("div");

    inside_container.id = `${uniqueKey}GridContainer_${i}`;

    inside_container.classList.add(
      "collection-table-container",
      "scrollable-content-table",
    );

    // Avoid style string
    inside_container.style.marginTop = "10px";

    // TABLE
    const inside_table = document.createElement("table");
    inside_table.id = `${uniqueKey}GridTable_${i}`;

    // THEAD
    const inside_thead = document.createElement("thead");
    inside_thead.id = `${uniqueKey}GridTHead_${i}`;
    inside_thead.classList.add("table-header");

    // TBODY
    const inside_tbody = document.createElement("tbody");
    inside_tbody.id = `${uniqueKey}GridTBody_${i}`;
    inside_tbody.innerHTML = "";

    // Build hierarchy
    inside_table.appendChild(inside_thead);
    inside_table.appendChild(inside_tbody);

    inside_container.appendChild(inside_table);

    inside_popup.insertBefore(inside_container, inside_buttonRow);

    let numMCQ = 0;

    try {
      numMCQ = Object.keys(MCQMap[mcqStatusArr[i]]).length;
    } catch (Exception) {}

    let totalRows = populateActionGrid(
      uniqueKey,
      mcqStatusArr[i] + " (" + numMCQ + ")",
      inside_columnNames,
      MCQMap[mcqStatusArr[i]],
      i,
    );
    let gridHeaderRow = document.getElementById(`${uniqueKey}GridTHRow_${i}`);

    inside_extraColumns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column; // Use displayName for the header
      th.style.textAlign = "center";
      gridHeaderRow.appendChild(th);
    });

    for (j = 0; j < totalRows; j++) {
      let row = document.getElementById(`${uniqueKey}GridTRow_${i}_${j}`);
      const cell = row.cells[1];

      if (!cell) continue;

      const text = cell.textContent.trim();

      if (text != "Not Available")
        cell.innerHTML = `<a href="${text}" target="_blank">${text}</a>`;
    }
  }
  // Show the parent popup
  SHOW_SPECIFIC_DIV(inside_parent_popup.id);
}

async function BGCQuestionnaire(
  rowNum,
  studentName,
  id,
  rowTBR,
  spiritualFlag,
) {
  // Show popup
  //Adding question map with array of elements enabled with yes and no

  const questions =
    spiritualFlag == 1
      ? {
          "Well connected with Mentor?": {
            Yes: [1],
            No: [2],
          },
          "Strictly following ISKCON rules and principles?": {
            Yes: [],
            No: [2],
          },
          "Willing to join NKD Community?": {
            Yes: [],
            No: [],
          },
        }
      : {
          "Willing to join NKD Community?": {
            Yes: [],
            No: [],
          },
        };

  const rejectionQuestion = "Willing to join NKD Community?";
  const columnNames = ["Question", "Response"];
  const backButton = document.getElementById("spiritualBGCBackButton");
  const submitButton = document.getElementById("spiritualBGCSubmitButton");
  const resetBtn = document.getElementById("spiritualBGCResetButton");
  const spiritualHeading = document.getElementById("spiritualBGCStatusText");
  const popup = document.getElementById("spiritualBGCSubPopup");
  const buttonRow = popup.querySelector(".button-row");

  submitButton.disabled = true;

  spiritualHeading.innerHTML =
    spiritualFlag == 0
      ? `!!No Spiritual Mentor FOUND!!<br/><br/>Questionnaire for : ${studentName}`
      : `Questionnaire for : ${studentName}`;

  backButton.onclick = () => {
    HidePopup("spiritualBGCPopup");
    SHOW_SPECIFIC_DIV(id);
  };

  let current = spiritualHeading.nextElementSibling;

  while (current && current !== buttonRow) {
    const next = current.nextElementSibling;
    current.remove();
    current = next;
  }

  // Add Table
  const container = document.createElement("div");

  container.id = `BGCGridContainer_${rowNum}`;

  container.classList.add(
    "collection-table-container",
    "scrollable-content-table",
  );

  // Avoid style string
  container.style.marginTop = "10px";

  // TABLE
  const table = document.createElement("table");
  table.id = `BGCGridTable_${rowNum}`;

  // THEAD
  const thead = document.createElement("thead");
  thead.id = `BGCGridTHead_${rowNum}`;
  thead.classList.add("table-header");

  thead.replaceChildren();

  const headerRow = document.createElement("tr");
  headerRow.id = `BGCGridTHRow_${rowNum}`;

  // Add table headers dynamically from columnNames array
  columnNames.forEach((column) => {
    const th = document.createElement("th");
    th.textContent = column; // Use displayName for the header
    th.style.textAlign = "center";
    headerRow.appendChild(th);
  });
  thead.appendChild(headerRow);

  // TBODY
  const tbody = document.createElement("tbody");
  tbody.id = `BGCGridTBody_${rowNum}`;
  tbody.replaceChildren();

  // Build hierarchy
  table.appendChild(thead);
  table.appendChild(tbody);

  container.appendChild(table);

  popup.insertBefore(container, buttonRow);

  Object.keys(questions).forEach((q, index) => {
    const row = document.createElement("tr");

    // Question cell
    const qCell = document.createElement("td");
    qCell.textContent = q;

    // Radio cell
    const rCell = document.createElement("td");

    const yes = document.createElement("input");
    yes.type = "radio";
    yes.name = `${index}_${rowNum}_question`;
    yes.value = "Yes";
    yes.dataset.questionText = q;

    const no = document.createElement("input");
    no.type = "radio";
    no.name = `${index}_${rowNum}_question`;
    no.value = "No";
    no.dataset.questionText = q;

    // Disable except first
    if (index !== 0) {
      yes.disabled = true;
      no.disabled = true;
    }

    rCell.append("Yes ", yes, " No ", no);

    const radioErrorDiv = document.createElement("div");
    radioErrorDiv.classList.add("error");
    radioErrorDiv.id = `${index}_${rowNum}_questionError`;

    rCell.appendChild(radioErrorDiv);
    row.append(qCell, rCell);
    tbody.appendChild(row);
  });

  table.addEventListener("change", (e) => {
    if (e.target.type !== "radio") return;

    const name = e.target.name;
    const index = Number(name.split("_")[0]);
    const errorDiv = document.getElementById(`${name}Error`);
    const value = e.target.value;

    errorDiv.innerHTML = "";

    let depArr = questions[e.target.dataset.questionText][value];

    for (let j = index + 1; j < Object.keys(questions).length; j++) {
      const nextRadios = table.querySelectorAll(
        `input[name="${j}_${rowNum}_question"]`,
      );

      if (nextRadios.length == 0) continue;

      document.getElementById(`${j}_${rowNum}_questionError`).innerHTML = "";

      if (depArr.includes(j)) {
        nextRadios.forEach((r) => {
          r.checked = false;
          r.disabled = false;
        });
      } else {
        nextRadios.forEach((r) => {
          r.checked = false;
          r.disabled = true;
        });
      }
    }

    if (depArr.length == 0) {
      submitButton.disabled = false;
    } else submitButton.disabled = true;
  });

  table.appendChild(tbody);
  container.appendChild(table);

  resetBtn.addEventListener("click", () => {
    SHOW_CONFIRMATION_POPUP("Do you want to reset the form?", () => {
      const radios = container.querySelectorAll('input[type="radio"]');

      radios.forEach((radio) => {
        // Clear selection
        radio.checked = false;

        document.getElementById(`${radio.name}Error`).innerHTML = "";

        // Get index from name
        const index = Number(radio.name.split("_")[0]);

        if (index >= 1) radio.disabled = true;
        else radio.disabled = false;
      });

      submitButton.disabled = true;
    });
  });

  submitButton.addEventListener("click", async () => {
    const rejectionRadio = container.querySelector(
      `input[type="radio"][data-question-text="${rejectionQuestion}"]`,
    );
    let status = "";
    let comment = "Parents not willing to make spiritual progress";

    if (rejectionRadio.disabled) {
      status = STATUS_CONSTANT.FinancePending;
      comment = "Spiritual BGC OK";
      updateDetails(
        rowTBR,
        `Clearing Spiritual BGC for: ${studentName}!`,
        { row: rowNum, user: selectedUser, comment: comment, action: status },
        studentName,
        "spiritualBGCGridPopup",
      );
    } else {
      const rejectionRadioValue = container.querySelector(
        `input[type="radio"][data-question-text="${rejectionQuestion}"]:checked`,
      ).value;
      if (rejectionRadioValue == "Yes") {
        status = STATUS_CONSTANT.SpiritualDevPending;
        comment = "Parents willing to connect to NKD Community";
        updateDetails(
          rowTBR,
          `Parents of ${studentName} willing to connect to NKD Community. Putting Spiritual BGC on hold!`,
          { row: rowNum, user: selectedUser, comment: comment, action: status },
          studentName,
          "spiritualBGCGridPopup",
        );
      } else {
        comment = "Parents not willing to make spiritual progress";
        status = STATUS_CONSTANT.Rejected;
        updateDetails(
          rowTBR,
          `Rejecting: ${studentName} as parents UNWILLING to make spiritual progress!`,
          { row: rowNum, user: selectedUser, comment: comment, action: status },
          studentName,
          "spiritualBGCGridPopup",
        );
      }
    }
  });
  SHOW_SPECIFIC_DIV("spiritualBGCPopup");
}

function viewPersonalDetailsWindow() {}

function viewAdmissionDetailsWindow() {}

function viewParentSpiritualProgressWindow() {
  setUserNameOnFrontScreen(userDetails["Student Name"], "user_spiritual");

  SHOW_SPECIFIC_DIV("userSpiritualMenuPopup");
}

function unauthPopup() {
  SHOW_ERROR_POPUP("Unauthorised!");
}

// Admission test date management (Admission Admin, Exam Admin and Superadmin only).
let stagedAdmissionTestDates = [];
let existingAdmissionTestDates = [];

function canManageAdmissionTestDates() {
  return [ADMIN_ROLES.Exam, ADMIN_ROLES.Super].includes(selectedRole);
}

function toIsoAdmissionDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const raw = String(value ?? "").trim();

  // Already in YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [year, month, day] = raw.split("-").map(Number);
    const parsed = new Date(year, month - 1, day);

    return parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
      ? raw
      : "";
  }

  // Accept DD/MM/YYYY, DD-MM-YYYY, DD/Mon/YYYY
  const match = raw.match(/^(\d{1,2})[-/]([A-Za-z]{3}|\d{1,2})[-/](\d{4})$/);

  if (!match) return "";

  const day = Number(match[1]);
  const monthPart = match[2].toLowerCase();
  const year = Number(match[3]);

  const monthNames = [
    "jan",
    "feb",
    "mar",
    "apr",
    "may",
    "jun",
    "jul",
    "aug",
    "sep",
    "oct",
    "nov",
    "dec",
  ];

  const month = /^\d+$/.test(monthPart)
    ? Number(monthPart)
    : monthNames.indexOf(monthPart) + 1;

  if (month < 1 || month > 12) return "";

  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return "";
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatAdmissionDate(isoDate, split_by = "-", reverse = 0) {
  let day, month, year;

  if (reverse == 0) [year, month, day] = isoDate.split(split_by).map(Number);
  else [day, month, year] = isoDate.split(split_by).map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getTodayIsoDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function getTomorrowIsoDate(diff = 1) {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + diff);
  return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
}

async function openAdmissionTestDateManager() {
  if (!canManageAdmissionTestDates()) {
    SHOW_ERROR_POPUP("You are not authorised to manage admission test dates.");
    return;
  }

  const dateInput = document.getElementById("newAdmissionTestDate");

  dateInput.min = getTomorrowIsoDate(3);
  dateInput.max = getTomorrowIsoDate(60);

  // Attach validation listener
  dateInput.removeEventListener("change", validateAdmissionTestDate);
  dateInput.addEventListener("change", validateAdmissionTestDate);

  document.getElementById("addAdmissionTestDateButton").disabled = true;
  document.getElementById("newAdmissionTestDateError").textContent = "";

  await loadAdmissionTestDates();
}

async function loadAdmissionTestDates() {
  if (!canManageAdmissionTestDates()) {
    SHOW_ERROR_POPUP("You are not authorised to view admission test dates.");
    return;
  }
  const body = document.getElementById("existingAdmissionDatesBody");
  body.innerHTML = '<tr><td colspan="2">Loading dates...</td></tr>';
  const response = await CALL_API(API_TYPE_CONSTANT.GET_TEST_DATES, 50);
  if (
    !response ||
    response.status === false ||
    response.status === "error" ||
    typeof response.data === "string"
  ) {
    body.innerHTML = '<tr><td colspan="2">Unable to load dates.</td></tr>';
    SHOW_ERROR_POPUP(response?.data || "Error loading backend dates!");
    return;
  }

  const payload = response.data;
  const dateValues = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.dates)
      ? payload.dates
      : [];

  existingAdmissionTestDates = [
    ...new Map(
      dateValues
        .map((item) => {
          const [rawDate, rawCount] = item.split(" - ");

          const date = toIsoAdmissionDate(rawDate.trim());
          const count = Number(rawCount?.trim()) || 0;

          return date ? [date, { date, count }] : null;
        })
        .filter(Boolean),
    ).values(),
  ].sort((a, b) => a.date.localeCompare(b.date));

  console.log("Existing admission test dates:", existingAdmissionTestDates);
  renderExistingAdmissionTestDates();
  renderStagedAdmissionTestDates();

  document.getElementById("newAdmissionTestDate").value = "";
  validateAdmissionTestDate();

  SHOW_SPECIFIC_DIV("admissionTestDateManagerPopup");
}

function renderExistingAdmissionTestDates() {
  const body = document.getElementById("existingAdmissionDatesBody");
  body.replaceChildren();
  if (!existingAdmissionTestDates.length) {
    const row = body.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 3;
    cell.textContent = "No admission test dates found.";
    return;
  }
  existingAdmissionTestDates.forEach((item, index) => {
    const row = body.insertRow();

    row.insertCell().textContent = String(index + 1);
    row.insertCell().textContent = formatAdmissionDate(item.date);
    row.insertCell().textContent = String(50 - Number(item.count));
  });
}

function stageAdmissionTestDate() {
  if (!validateAdmissionTestDate()) return;

  const input = document.getElementById("newAdmissionTestDate");
  const date = input.value;

  stagedAdmissionTestDates.push(date);
  stagedAdmissionTestDates.sort();

  input.value = "";

  // Reset button and validation message
  document.getElementById("addAdmissionTestDateButton").disabled = true;
  document.getElementById("newAdmissionTestDateError").textContent = "";

  renderStagedAdmissionTestDates();
}

function renderStagedAdmissionTestDates() {
  const body = document.getElementById("stagedAdmissionDatesBody");
  body.replaceChildren();
  if (!stagedAdmissionTestDates.length) {
    const row = body.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 2;
    cell.textContent = "No new dates selected.";
  } else {
    stagedAdmissionTestDates.forEach((date) => {
      const row = body.insertRow();
      row.insertCell().textContent = formatAdmissionDate(date);
      const actionCell = row.insertCell();
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "red admission-date-remove";
      removeButton.textContent = "Remove";
      removeButton.addEventListener("click", () =>
        removeStagedAdmissionTestDate(date),
      );
      actionCell.appendChild(removeButton);
    });
  }
  document.getElementById("saveAdmissionTestDatesButton").disabled =
    stagedAdmissionTestDates.length === 0;
}

function removeStagedAdmissionTestDate(date) {
  stagedAdmissionTestDates = stagedAdmissionTestDates.filter(
    (item) => item !== date,
  );
  renderStagedAdmissionTestDates();
}

function clearStagedAdmissionDates() {
  stagedAdmissionTestDates = [];
  renderStagedAdmissionTestDates();
}

async function saveAdmissionTestDates() {
  if (!canManageAdmissionTestDates()) {
    SHOW_ERROR_POPUP("You are not authorised to add admission test dates.");
    return;
  }

  if (!stagedAdmissionTestDates.length) {
    SHOW_INFO_POPUP("Please add at least one date.");
    return;
  }

  console.log("Saving admission test dates:", stagedAdmissionTestDates);

  const datesToSave = [...stagedAdmissionTestDates];

  const response = await CALL_API(
    API_TYPE_CONSTANT.ADD_ADMISSION_TEST_DATES,
    datesToSave,
  );

  if (
    !response ||
    response.status === false ||
    response.status === "error" ||
    response.data?.status === "error"
  ) {
    SHOW_ERROR_POPUP(
      response?.data?.message || response?.data || ADMIN_FAILURE_MSG,
    );
    return;
  }

  stagedAdmissionTestDates = [];

  SHOW_SUCCESS_POPUP(
    response.data?.message || "Admission test dates saved successfully.",
  );

  SHOW_SPECIFIC_DIV("adminMenuPopup");
}

// ---------- Logout ----------
function onLogoutClick() {
  selectedUser = "";
  selectedRole = "";
  userDetails = {};
  document.getElementById("passworTxtBox").value = "";
  document.getElementById("inputPasswordError").innerHTML = "";
  togglePasswordVisibility(false);
  goHome();
}

// Enter on the password field logs in
document
  .getElementById("passworTxtBox")
  .addEventListener("keydown", function (event) {
    if (event.key === "Enter") submitPass();
  });

// Show / hide the login password; pass false to force it hidden
function togglePasswordVisibility(show) {
  const input = document.getElementById("passworTxtBox");
  const toggle = document.querySelector("#password-field .pw-toggle");
  if (!input || !toggle) return;
  const isManualToggle = show === undefined;
  if (isManualToggle) show = input.type === "password";
  input.type = show ? "text" : "password";
  toggle.classList.toggle("is-visible", show);
  toggle.setAttribute("aria-pressed", String(show));
  toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  if (isManualToggle) input.focus();
}

// The MCQ grid opens from the admin's spiritual progress grid or from the
// parent's spiritual menu: Back returns to whichever it came from
function closeMCQGrid() {
  SHOW_SPECIFIC_DIV(
    selectedRole.includes("admin")
      ? "spiritualDevGridPopup"
      : "userSpiritualMenuPopup",
  );
}

// ---------- Header: account menu, screen name and Back to Home ----------
const HOME_SCREENS = ["adminMenuPopup", "userMenuPopup"];
const LOGGED_OUT_HOME = "mainContainer";
const ROLE_LABELS = {
  [ADMIN_ROLES.Super]: "Super Admin",
  [ADMIN_ROLES.Finance]: "Finance Admin",
  [ADMIN_ROLES.Admission]: "Admission Admin",
  [ADMIN_ROLES.Exam]: "Exam Admin",
  user: "Parent",
};
// Screens opened without a menu tile still get a name in the header
const SCREEN_NAMES = {
  passwordPopup: "Login",
  registrationContainer: "Student Registration",
  userSpiritualMenuPopup: "Spiritual Progress",
  pendingStudentTestsGridPopup: "Schedule by Student",
  pendingClassTestsGridPopup: "Schedule by Class",
  uploadMarksContainer: "Upload Entrance Test Marks",
  spiritualBGCContainer: "Spiritual Background Check",
  spiritualBGCPopup: "Spiritual Background Check",
  spiritualDevMCQGridPopup: "MCQ Status",
  approvePopup: "Approve Candidature",
};
let currentAppTile = null;

// Capture phase: the tiles open their screen after an API call, and the
// header has to know which tile it was by then
document.addEventListener(
  "click",
  function (event) {
    const tile = event.target.closest?.(".quick-link");
    if (tile) currentAppTile = tile;
  },
  true,
);

function isLoggedIn() {
  return !!selectedRole;
}

function getHomeScreen() {
  if (!isLoggedIn()) return LOGGED_OUT_HOME;
  return selectedRole.includes("admin") ? "adminMenuPopup" : "userMenuPopup";
}

function updateHeaderUser(screenId) {
  const menu = document.getElementById("headerUserMenu");
  if (!menu) return;
  const name = isLoggedIn() ? selectedUser || "" : "";
  const role = ROLE_LABELS[selectedRole] || "Signed in";

  closeHeaderUserMenu();
  menu.hidden = !HOME_SCREENS.includes(screenId) || !name;

  document.getElementById("headerUserName").textContent = name;
  document.getElementById("headerUserName").title = name;
  document.getElementById("headerUserRole").textContent = role;
  document.getElementById("headerUserInfoName").textContent = name;
  document.getElementById("headerUserInfoRole").textContent = role;

  updateAppContext(screenId);
}

// Inside a screen the header names it and offers a way back home
function updateAppContext(screenId) {
  const isHome =
    HOME_SCREENS.includes(screenId) || screenId === LOGGED_OUT_HOME;
  if (isHome) currentAppTile = null;

  const tileName =
    currentAppTile?.querySelector(".quick-link__name")?.textContent ?? "";
  const appName = isHome ? "" : SCREEN_NAMES[screenId] || tileName;
  const brandTag = document.getElementById("headerBrandTag");

  document.getElementById("headerBackBtn").hidden = isHome;
  brandTag.textContent = appName || "Admissions 2027-28";
  brandTag.title = appName;
}

// Screens with their own cleanup keep going through their existing handler
function goBackToAppHome() {
  const openScreen = [...document.querySelectorAll(".popup")].find(
    (popup) => popup.style.display === "flex",
  );

  switch (openScreen?.id) {
    case "registrationContainer":
      resetFormGenData(1);
      break;
    case "passwordPopup":
      goHome();
      break;
    default:
      SHOW_SPECIFIC_DIV(getHomeScreen());
  }
}

function closeHeaderUserMenu() {
  document.getElementById("headerUserMenu").classList.remove("is-open");
  document
    .getElementById("headerUserTrigger")
    .setAttribute("aria-expanded", "false");
}

function toggleHeaderUserMenu() {
  const isOpen = document
    .getElementById("headerUserMenu")
    .classList.toggle("is-open");
  document
    .getElementById("headerUserTrigger")
    .setAttribute("aria-expanded", String(isOpen));
}

document.addEventListener("click", function (event) {
  if (!document.getElementById("headerUserMenu").contains(event.target)) {
    closeHeaderUserMenu();
  }
});

document.addEventListener("keydown", function (event) {
  const menu = document.getElementById("headerUserMenu");
  if (event.key === "Escape" && menu.classList.contains("is-open")) {
    closeHeaderUserMenu();
    document.getElementById("headerUserTrigger").focus();
  }
});
