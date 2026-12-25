userSpiritualLectureBtn.addEventListener("click", () => {
  populateMCQGrid("Lecture", userDetails["row"], userDetails["Student Name"]);
});

userSpiritualBookBtn.addEventListener("click", () => {
  populateMCQGrid("Book", userDetails["row"], userDetails["Student Name"]);
});

document
  .getElementById("checklistContainer")
  .addEventListener("change", (e) => {
    if (e.target.type === "checkbox") {
      updateCheckboxSubmitState();
    }
  });

document.getElementById("rejectReason").addEventListener("input", function () {
  const isValid = validateName(this);

  document.getElementById("rejectSubmitButton").disabled = !isValid;
});

document
  .getElementById("openRegistrationBtn")
  .addEventListener("click", async () => {
    const dobInput = document.getElementById("dob");
    dobInput.max = getDateYearsAgo(30);
    dobInput.min = getDateYearsAgo(204);

    let retCode = await getTestDates();

    if (retCode === 1) {
      if (testSlotsArr.length == 0)
        SHOW_INFO_POPUP(
          "Thank you for your interest in Gaurang Gururkul<br/><br/>Admissions are currently Closed!<br/><br/>Please contact us at public@gauranggurukul.org for more information!",
        );
      else {
        addDatesToDropdown("preferredDate");
        SHOW_SPECIFIC_DIV("registrationContainer");
      }
    }
  });

document.getElementById("dob").addEventListener("change", function () {
  validateDate(this);
});

document.getElementById("passworTxtBox").addEventListener("input", function () {
  document.getElementById("inputPasswordError").innerHTML = "";
});

document
  .getElementById("registrationContainer")
  .querySelectorAll("textarea")
  .forEach((input) => {
    input.addEventListener("change", function () {
      validateTextarea(input);
    });
  });

document
  .getElementById("registrationContainer")
  .querySelectorAll('input[name="gender"]')
  .forEach((input) => {
    input.addEventListener("change", function () {
      validateRadioGroup(input);
      updateRadioState();
    });
  });

document
  .getElementById("registrationContainer")
  .querySelectorAll("select[required]")
  .forEach((select) => {
    select.addEventListener("change", function () {
      validateSelect(select);
      updateRadioState();
    });
  });

document
  .getElementById("registrationContainer")
  .querySelectorAll('input[name="spiritual"]')
  .forEach((input) => {
    input.addEventListener("change", function () {
      validateRadioGroup(input);
      const dependentDiv = document.getElementById(input.name + "Wrapper");

      if (document.getElementById("spiritualYes").checked)
        dependentDiv.style.display = "block";
      else {
        dependentDiv.style.display = "none";

        const errors = dependentDiv.querySelectorAll(".error");
        errors.forEach((err) => {
          document.getElementById(err.id.split("Error")[0]).value = "";
          err.innerHTML = ""; // clear error messages
        });
      }
    });
  });

document
  .getElementById("registrationContainer")
  .querySelectorAll('input[type="email"]')
  .forEach((input) => {
    input.addEventListener("change", function () {
      validateEmail(input);
    });
  });

document
  .getElementById("registrationContainer")
  .querySelectorAll('input[type="text"]')
  .forEach((input) => {
    input.addEventListener("change", function () {
      if (
        document.getElementById(input.id).getAttribute("inputmode") != "numeric"
      )
        validateName(input);
      else validateNumber(input);
    });
  });

function validateAndProceed() {
  let valid = validateAll("registrationForm");

  if (valid) {
    let result = buildFieldValueGrid("registrationForm");

    SHOW_CONFIRMATION_GRID_POPUP(
      result.gridData,
      result.columns,
      () =>
        SHOW_CONFIRMATION_POPUP(
          "Are you sure you want to submit the form with given details!",
          saveNewRegistration,
        ),
      "Submit",
      "Edit",
      "Verify Details!",
    );
  } else SHOW_ERROR_POPUP("Please rectify the incorrect data in the form!");

  return valid;
}

function validateAll(formId) {
  const form = document.getElementById(formId);
  if (!form) return false;

  let valid = true;
  const record = (result) => {
    if (!result) valid = false;
  };

  form.querySelectorAll('input[type="date"]').forEach((input) => {
    if (!isInsideDisplayNone(input))
      record(validateDate(input, input.required));
  });

  form.querySelectorAll('input[type="email"]').forEach((input) => {
    if (!isInsideDisplayNone(input)) record(validateEmail(input));
  });

  form.querySelectorAll('input[type="text"]').forEach((input) => {
    if (isInsideDisplayNone(input)) return;

    if (input.getAttribute("inputmode") === "numeric") {
      record(validateNumber(input));
    } else {
      record(validateName(input));
    }
  });

  form.querySelectorAll('input[type="number"]').forEach((input) => {
    if (isInsideDisplayNone(input)) return;

    const errorDiv = document.getElementById(`${input.id}Error`);
    const value = input.value.trim();
    const number = Number(value);
    const min = input.min === "" ? -Infinity : Number(input.min);
    const max = input.max === "" ? Infinity : Number(input.max);

    if (errorDiv) errorDiv.textContent = "";

    if (value === "" || !Number.isFinite(number)) {
      if (errorDiv) errorDiv.textContent = "Please enter marks!";
      valid = false;
    } else if (number < min || number > max) {
      if (errorDiv)
        errorDiv.textContent = `Marks must be between ${input.min} and ${input.max}%`;
      valid = false;
    }
  });

  const checkedRadioNames = new Set();
  form.querySelectorAll('input[type="radio"]').forEach((radio) => {
    if (checkedRadioNames.has(radio.name)) return;
    checkedRadioNames.add(radio.name);

    if (!isInsideDisplayNone(radio)) record(validateRadioGroup(radio));
  });

  form.querySelectorAll("textarea").forEach((input) => {
    if (!isInsideDisplayNone(input)) record(validateTextarea(input));
  });

  form.querySelectorAll("select[required]").forEach((select) => {
    if (!isInsideDisplayNone(select)) record(validateSelect(select));
  });

  return valid;
}

function validateNumber(input) {
  const enteredNum = input.value.trim();
  const numPattern = /^[0-9]+$/;
  const errorDiv = document.getElementById(`${input.id}Error`);
  const maxlen = input.getAttribute("maxlength");
  const minlen = input.getAttribute("minlength");

  if (errorDiv) errorDiv.textContent = "";

  if (enteredNum === "") {
    if (input.required) {
      if (errorDiv) errorDiv.textContent = "Please enter a valid number!";
      return false;
    }
    return true;
  }

  if (!numPattern.test(enteredNum)) {
    if (errorDiv) errorDiv.textContent = "Please enter only digits!";
    return false;
  }

  if (minlen !== null && enteredNum.length < Number(minlen)) {
    if (errorDiv)
      errorDiv.textContent = `Please enter a valid number of minimum ${minlen} digits!`;
    return false;
  }

  if (maxlen !== null && enteredNum.length > Number(maxlen)) {
    if (errorDiv)
      errorDiv.textContent = `Please enter a valid number of ${maxlen} digits!`;
    return false;
  }

  if (
    Number(maxlen) === 10 &&
    (enteredNum.length !== 10 || Number(enteredNum) <= 6000000000)
  ) {
    if (errorDiv) errorDiv.textContent = "Please enter a valid number!";
    return false;
  }

  if (
    maxlen !== null &&
    minlen === null &&
    enteredNum.length !== Number(maxlen)
  ) {
    if (errorDiv)
      errorDiv.textContent = `Please enter a valid number of ${maxlen} digits!`;
    return false;
  }

  return true;
}

function validateName(input) {
  const namePattern = /^[A-Za-z ]+$/;
  const errorDiv = document.getElementById(`${input.id}Error`);
  const inputName = input.value.replace(/\s+/g, " ").trim();
  const minLength = Number(input.getAttribute("minlength") || 5);

  if (errorDiv) errorDiv.textContent = "";
  if (!input.required && inputName === "") return true;

  if (inputName.length < minLength) {
    if (errorDiv)
      errorDiv.textContent = `Need at least ${minLength} characters excluding extra spaces!`;
    return false;
  }

  if (!namePattern.test(inputName)) {
    if (errorDiv) errorDiv.textContent = "Only letters and spaces allowed!";
    return false;
  }

  return true;
}

function validateTextarea(input) {
  const namePattern = /^[A-Za-z0-9,/. \-\s]+$/;
  const errorDiv = document.getElementById(`${input.id}Error`);
  const value = input.value.trim();

  if (errorDiv) errorDiv.textContent = "";

  if (value === "") {
    if (input.required) {
      if (errorDiv) errorDiv.textContent = "This field is required!";
      return false;
    }
    return true;
  }

  if (value.length < Number(input.minlength || 0)) {
    if (errorDiv)
      errorDiv.textContent = `Need at least ${input.minlength} characters!`;
    return false;
  }

  if (!namePattern.test(value)) {
    if (errorDiv)
      errorDiv.textContent =
        "Only letters, numbers, spaces and special characters (. , / -) allowed!";
    return false;
  }

  return true;
}

function validateEmail(input) {
  const email = input.value.trim();
  const errorDiv = document.getElementById(`${input.id}Error`);
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (errorDiv) errorDiv.textContent = "";

  if (email === "" && !input.required) return true;

  if (!emailPattern.test(email)) {
    if (errorDiv) errorDiv.textContent = "Enter a valid email address!";
    return false;
  }

  return true;
}

function validateDate(dateInput, required = true) {
  const errorDiv = document.getElementById(`${dateInput.id}Error`);

  if (errorDiv) errorDiv.textContent = "";

  // ✅ Empty check
  if (!dateInput.value) {
    if (required) {
      errorDiv && (errorDiv.textContent = "Please select a date.");
      return false;
    }
    return true;
  }

  const selected = new Date(dateInput.value);

  // Detect invalid date
  if (isNaN(selected.getTime())) {
    errorDiv && (errorDiv.textContent = "Invalid date.");
    return false;
  }

  // Convert min/max safely
  const min = dateInput.min ? new Date(dateInput.min) : null;
  const max = dateInput.max ? new Date(dateInput.max) : null;

  if (min && selected < min) {
    errorDiv &&
      (errorDiv.textContent = `Not before ${convertDate(dateInput.min)}`);
    return false;
  }

  if (max && selected > max) {
    errorDiv &&
      (errorDiv.textContent = `Not after ${convertDate(dateInput.max)}`);
    return false;
  }

  return true;
}

function validateRadioGroup(input) {
  const checked = document.querySelector(`input[name="${input.name}"]:checked`);

  const errorDiv = document.getElementById(input.name + "Error");

  if (errorDiv) errorDiv.textContent = "";

  if (!checked) {
    if (errorDiv) errorDiv.textContent = "Please select an option!";
    return false;
  }

  return true;
}

function validateSelect(selectEl) {
  const errorEl = document.getElementById(selectEl.id + "Error");

  if (errorEl) errorEl.textContent = "";

  if (selectEl.hasAttribute("required") && selectEl.value === "") {
    if (errorEl) errorEl.textContent = "Please select an option from the list!";
    return false;
  }

  return true;
}

function validateAdmissionTestDate() {
  const input = document.getElementById("newAdmissionTestDate");
  const addButton = document.getElementById("addAdmissionTestDateButton");
  const errorDiv = document.getElementById("newAdmissionTestDateError");

  const date = input.value;

  // Disable button and clear previous error
  addButton.disabled = true;
  errorDiv.textContent = "";

  if (!date) return false;

  const minDate = getTomorrowIsoDate(testDateMinDays);
  const maxDate = getTomorrowIsoDate(testDateMaxDays);

  if (date < minDate) {
    errorDiv.textContent = `Test date must be at least ${testDateMinDays} days from today.`;
    return false;
  }

  if (date > maxDate) {
    errorDiv.textContent = `Test date cannot be more than ${testDateMaxDays} days from today.`;
    return false;
  }

  console.log(date);
  console.log(stagedAdmissionTestDates);

  if (
    existingAdmissionTestDates.some((item) => item.date === date) ||
    stagedAdmissionTestDates.includes(date)
  ) {
    errorDiv.textContent =
      "This date already exists or has already been selected.";
    return false;
  }

  // All validations passed
  addButton.disabled = false;
  return true;
}
