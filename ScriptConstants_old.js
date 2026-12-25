//api constant

const APPLICATION_URL =
  "https://script.google.com/macros/s/AKfycbyBHvfSGBMqsD9QM06ZgOnax4B_vo36HgZBjOh0SAaPnQLIWgdPehM_tX1EB_1becgv/exec";

const IMAGE_CONSTANT = {
  clickHere: "https://i.postimg.cc/g0LSdBpL/Click-Here.jpg",
  addUserIcon: "https://imghost.net/ib/E5PegaLvH4xfUED_1729512954.png",
  confirmationIcon: "https://i.ibb.co/BsvQsfb/Confirmation-icon.png",
  deleteIcon: "https://i.postimg.cc/cJZRzYzT/delete-Icon.png",
};
const API_TYPE_CONSTANT = {
  REGISTER: "REGISTER",
  GET_USER_BY_PASSWORD: "GET_USER_BY_PASSWORD",
  GET_REGISTRATIONS: "GET_REGISTRATIONS",
  UPDATE: "UPDATE",
  ASSIGN_DATES: "ASSIGN_DATES",
  UPLOAD_MARKS: "UPLOAD_MARKS",
  GET_MCQ_STATUS: "GET_MCQ_STATUS",
  GET_TEST_DATES: "GET_TEST_DATES"
};
const DATE_FORMAT_CONSTANT = {
  grid: "DD MMM YYYY",
  database: "yyyy-MM-dd",
  gridWithDate: "DD MMM YYYY hh:mm A",
};

const FAILURE_MESSAGE = "Something went wrong, please contact HG Ajit Krishna Das: 9313198183"
const ADMIN_FAILURE_MSG = "Some problem from backend!"

const PASSWORD_ERROR_STR = "Please enter a correct password";
const DATE_UTC = new Date().toISOString();

const CONTROL_TYPE_CONSTAINT = {
  input: "input",
  button: "button",
  checkbox: "checkbox",
};

//page constant
const PASSWORD_CONTAINER = "passwordContainer";
const HM_CONTANER = "homeContainer";
const DM_CONTAINER = "donorMasterContainer";

const bheeshmUserNameLSKey = "bheeshmUserName";
const bheeshmUserFacilitatorLSKey = "bheeshmUserFacilitator";

const POPUP_CONSTANT = {
  error: "errorPopup",
  success: "successPopup",
};

const ICON_CONSTANT = {
  downloadIcon: "https://cdn-thumbs.imagevenue.com/85/09/8b/ME196HF8_t.png",
};

const ROLE_CONSTANT = {
  admin: "Admin",
  superAdmin: "Super Admin",
};

const ERROR_MESSAGE_CONSTANT = {
  general: "Something Went Wrong",
};

function getFormattedDateForDownload() {
  const today = new Date();
  const day = today.getDate();
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const month = monthNames[today.getMonth()];
  return `${day}${daySuffix(day)}${month}`;
}

const ExcelDate = getFormattedDateForDownload();

const VALIDATION_CONSTANT = {
  numberWithDecimal: "^d*.?d*$",
};
