userSpiritualLectureBtn.addEventListener("click", () => {
  populateMCQGrid("Lecture",userDetails["row"],userDetails["Student Name"])
});

userSpiritualBookBtn.addEventListener("click", () => {
  populateMCQGrid("Book",userDetails["row"],userDetails["Student Name"])
});

document.getElementById("checklistContainer").addEventListener("change", (e) => {
  if (e.target.type === "checkbox") {
    updateCheckboxSubmitState();
  }
});

document.getElementById("rejectReason").addEventListener("input", function() {
  const isValid = validateName(this)

  document.getElementById("rejectSubmitButton").disabled = !isValid
})

document.getElementById("openRegistrationBtn").addEventListener("click", async () => {

    const dobInput = document.getElementById("dob");
    dobInput.max = getDateYearsAgo(30);
    dobInput.min = getDateYearsAgo(204);

    let retCode = await getTestDates()

    if(retCode === 1)
    {
      if(testSlotsArr.length == 0)
        SHOW_INFO_POPUP("Thank you for your interest in Gaurang Gururkul<br/><br/>Admissions are currently Closed!<br/><br/>Please contact us at public@gauranggurukul.org for more information!");
      else{
        addDatesToDropdown("preferredDate")
        SHOW_SPECIFIC_DIV("registrationContainer");
      }
    }
});

document.getElementById("dob").addEventListener("change", function () {
    validateDate(this)
});

document.getElementById("passworTxtBox").addEventListener("input", function () {
     document.getElementById("inputPasswordError").innerHTML = ""
});

document.getElementById("registrationContainer").querySelectorAll('textarea').forEach(input => {
        input.addEventListener("change", function () {
          validateTextarea(input);
    });
});

document.getElementById("registrationContainer").querySelectorAll('input[name="gender"]').forEach(input => {
    input.addEventListener("change", function () {
        validateRadioGroup(input);
        updateRadioState()
    });
});

document.getElementById("registrationContainer").querySelectorAll('select[required]').forEach(select => {
    select.addEventListener("change", function () {
        validateSelect(select);
        updateRadioState()
    });
});

document.getElementById("registrationContainer").querySelectorAll('input[name="spiritual"]').forEach(input => {
    input.addEventListener("change", function () {
        validateRadioGroup(input);
        const dependentDiv = document.getElementById(input.name+"Wrapper")
    
        if(document.getElementById("spiritualYes").checked)
          dependentDiv.style.display = "block";
        else
        {
          dependentDiv.style.display = "none";
                    
          const errors = dependentDiv.querySelectorAll('.error');
          errors.forEach(err => {
            document.getElementById(err.id.split("Error")[0]).value = "";
            err.innerHTML = ""; // clear error messages
          });
        }
    });
});

document.getElementById("registrationContainer").querySelectorAll('input[type="email"]').forEach(input => {
    input.addEventListener("change", function () {
        validateEmail(input);
    });
});

document.getElementById("registrationContainer").querySelectorAll('input[type="text"]').forEach(input => {
    input.addEventListener("change", function () {
        if(document.getElementById(input.id).getAttribute("inputmode") != "numeric")
          validateName(input);
        else
          validateNumber(input);
    });
});

function validateAndProceed(){
    let valid = validateAll("registrationForm");

    if(valid){
      let result = buildFieldValueGrid("registrationForm");

      SHOW_CONFIRMATION_GRID_POPUP(result.gridData,result.columns,() => SHOW_CONFIRMATION_POPUP("Are you sure you want to submit the form with given details!",saveNewRegistration),"Submit","Edit","Verify Details!");
    }
    else
      SHOW_ERROR_POPUP("Please rectify the incorrect data in the form!");

    return valid;
}

function validateAll(formId){
    let inputForm = document.getElementById(formId)
    let valid = true;

    inputForm.querySelectorAll('input[type="date"]').forEach(input => {
        if(isInsideDisplayNone(input)){
          return;
        }

        validateDate(input);
    });

    inputForm.querySelectorAll('input[type="email"]').forEach(input => {
        validateEmail(input);
    });

    inputForm.querySelectorAll('input[type="text"]').forEach(input => {
        if(isInsideDisplayNone(input)){
          return;
        }

        if(document.getElementById(input.id).getAttribute("inputmode") != "numeric")
          validateName(input);
        else
          validateNumber(input);
    });

    inputForm.querySelectorAll('input[type="number"]').forEach(input => {

      const errorDiv = document.getElementById(input.id+"Error")

      const val = Number(input.value);
       
      if(input.value === ""){
          errorDiv.textContent = "Please enter marks!";
          return;
      }

      if(val < input.min || val > input.max){
          errorDiv.textContent = `Marks must be between ${input.min} and ${input.max}%`;
          return;
      }

      errorDiv.textContent = "";
        
    });

    const radioNames = [...new Set(
    [...inputForm.querySelectorAll('input[type="radio"]')]
        .map(r => r)
    )];

    for(const radInput of radioNames){
      if(isInsideDisplayNone(radInput)){
          continue;
        }

      if(validateRadioGroup(radInput)){
        document.getElementById(radInput.name + "Error").innerHTML = "";
      }
    }

    inputForm.querySelectorAll('textarea').forEach(input => {
        validateTextarea(input);
    });

    inputForm.querySelectorAll('select[required]').forEach(select => {
        if(isInsideDisplayNone(select)){
          return;
        }
        validateSelect(select)
    });

    inputForm.querySelectorAll('.popup-content .error').forEach(e => {
      if(e.innerHTML.trim() != ""){
        valid = false;
      }
    });

    return valid;
}

function validateNumber(input){
  const enteredNum = input.value.trim();
  const numPattern = /^[0-9]+$/;
  const errorDiv = document.getElementById(input.id+"Error")
  maxlen = input.getAttribute("maxlength")
  minlen = input.getAttribute("minlength")
  errorDiv.innerHTML = ""
  
  if(enteredNum != ""){
    if(!numPattern.test(enteredNum)){
        errorDiv.innerHTML = "Please enter only digits!";
        return false
    }

    if(minlen != null){
      if(enteredNum.length < minlen){
        errorDiv.innerHTML = "Please enter a valid number of minimum "+minlen+" digits!";
        return false
      }
      else
       return true; 
    }

    if (maxlen == 10 && (enteredNum.length != 10 || Number(enteredNum) <= 6000000000)) {
        errorDiv.innerHTML = "Please enter a valid number!";
        return false
    }

    if (enteredNum.length != maxlen) {
        errorDiv.innerHTML = "Please enter a valid number of "+maxlen+" digits!";
        return false
    }
  }
  else if(input.required){
      errorDiv.innerHTML = "Please enter a valid number!";
      return false
  }

  return true
}

function validateName(input){
  const namePattern = /^[A-Za-z ]+$/;
  const errorDiv = document.getElementById(input.id+"Error")
  
  errorDiv.innerHTML = ""

  let inputName = input.value.replace(/\s+/g, ' ').trim();
  let minLength = input.getAttribute("minlength") != null ? input.getAttribute("minlength") : 5

  if(!input.required && inputName == ""){
    return true
  }

  if (inputName.length < minLength) {
      errorDiv.innerHTML = `Need atleast ${minLength} characters excluding any extra spaces!`;
      return false
  }

  if (!namePattern.test(inputName)) {
      errorDiv.innerHTML = "Only letters and spaces allowed!";
      return false
  }

  return true
}

function validateTextarea(input){
  const namePattern = /^[A-Za-z0-9,/. \-\s]+$/;
  const errorDiv = document.getElementById(input.id+"Error")
  
  errorDiv.innerHTML = ""

  let inputName = input.value.trim();

  if(!input.required && inputName == ""){
    return true
  }

  if (inputName.length < input.minlength) {
      errorDiv.innerHTML = `Need atleast ${input.minlength} characters!`;
      return false
  }

  if (!namePattern.test(inputName)) {
      errorDiv.innerHTML = "Only letters, numbers, spaces and special characters(. , / -) allowed!";
      return false
  }

  return true
}

function validateEmail(input){
  let email = input.value.trim();
  const errorDiv = document.getElementById(input.id+"Error")
  
  errorDiv.innerHTML = ""

  let emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email == "" || !emailPattern.test(email)) {
      errorDiv.innerHTML = "Enter a valid email address!";
      return false
  }

  return true
}

function validateDate(dateInput,required=true){
    const errorDiv = document.getElementById(`${dateInput.id}Error`);

    console.log(`Checking the date: ${dateInput.id}`)

    if(errorDiv) errorDiv.textContent = "";

    // ✅ Empty check
    if(!dateInput.value){
      if(required){
        errorDiv && (errorDiv.textContent = "Please select a date.");
        return false;
      }
      return true
    }

    const selected = new Date(dateInput.value);
    
    // Detect invalid date
    if(isNaN(selected.getTime())){
        errorDiv && (errorDiv.textContent = "Invalid date.");
        return false;
    }

    // Convert min/max safely
    const min = dateInput.min ? new Date(dateInput.min) : null;
    const max = dateInput.max ? new Date(dateInput.max) : null;

    if(min && selected < min){
        errorDiv && (errorDiv.textContent =
            `Not before ${convertDate(dateInput.min)}`);
        return false;
    }

    if(max && selected > max){
        errorDiv && (errorDiv.textContent =
            `Not after ${convertDate(dateInput.max)}`);
        return false;
    }

    return true;
}

function validateRadioGroup(input) {

    const checked = document.querySelector(
        `input[name="${input.name}"]:checked`
    );

    const errorDiv = document.getElementById(input.name + "Error");

    errorDiv.innerHTML = "";

    if (!checked) {
        errorDiv.innerHTML = "Please select an option!";
        return false;
    }

    return true;
}

function validateSelect(selectEl) {
    const errorEl = document.getElementById(selectEl.id + "Error");

    errorEl.textContent = "";

    if (selectEl.hasAttribute("required") && selectEl.value === "") {
      errorEl.innerHTML = "Please select an option from the list!";
      return false;
    }

    return true;
}