
const form = document.getElementById("loanForm");
const submitBtn = document.getElementById("submitBtn");
const buttonText = document.getElementById("buttonText");

const resultSection = document.getElementById("resultSection");
const resultCard = document.getElementById("resultCard");
const errorMessage = document.getElementById("errorMessage");

const API_URL = "/";


function getLoanData() {
    return {
        person_age: Number(document.getElementById("person_age").value),

        person_income: Number(document.getElementById("person_income").value),

        person_home_ownership:
            document.getElementById("person_home_ownership").value,

        person_emp_length:
            Number(document.getElementById("person_emp_length").value),

        loan_intent:
            document.getElementById("loan_intent").value,

        loan_grade:
            document.getElementById("loan_grade").value,

        loan_amnt:
            Number(document.getElementById("loan_amnt").value),

        loan_int_rate:
            Number(document.getElementById("loan_int_rate").value),

        loan_percent_income:
            Number(document.getElementById("loan_percent_income").value),

        cb_person_default_on_file:
            document.getElementById("cb_person_default_on_file").value,

        cb_person_cred_hist_length:
            Number(document.getElementById("cb_person_cred_hist_length").value)
    };
}


function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove("hidden");

    errorMessage.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


function hideError() {
    errorMessage.classList.add("hidden");
}


function validateData(data) {

    if (data.person_age < 18 || data.person_age > 100) {
        return "Applicant age must be between 18 and 100.";
    }

    if (data.person_income <= 0) {
        return "Annual income must be greater than zero.";
    }

    if (data.person_emp_length < 0) {
        return "Employment length cannot be negative.";
    }

    if (data.loan_amnt <= 0) {
        return "Loan amount must be greater than zero.";
    }

    if (data.loan_int_rate < 0 || data.loan_int_rate > 100) {
        return "Please enter a valid interest rate.";
    }

    if (
        data.loan_percent_income < 0 ||
        data.loan_percent_income > 1
    ) {
        return "Loan-to-income ratio must be between 0 and 1.";
    }

    if (data.cb_person_cred_hist_length < 0) {
        return "Credit history length cannot be negative.";
    }

    return null;
}


// FORM SUBMISSION
form.addEventListener("submit", async function(event) {

    event.preventDefault();

    hideError();

    // Native browser validation
    if (!form.reportValidity()) {
        return;
    }

    const loanData = getLoanData();

    const validationError = validateData(loanData);

    if (validationError) {
        showError(validationError);
        return;
    }

    // Loading state
    submitBtn.disabled = true;
    buttonText.textContent = "Analyzing application...";

    const arrow = submitBtn.querySelector(".arrow");
    arrow.textContent = "···";

    try {

        const response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(loanData)
        });


        if (!response.ok) {

            const errorData = await response.json().catch(() => ({}));

            throw new Error(
                errorData.detail
                    ? JSON.stringify(errorData.detail)
                    : `Server error: ${response.status}`
            );
        }


        const result = await response.json();

        displayResults(result);

    } catch (error) {

        console.error("Prediction error:", error);

        showError(
            error.message.includes("Failed to fetch")
                ? "Unable to connect to the API. Check whether the server is running."
                : error.message
        );

    } finally {

        submitBtn.disabled = false;
        buttonText.textContent = "Analyze application";
        arrow.textContent = "→";

    }

});


// DISPLAY MODEL RESULTS
function displayResults(data) {

    const probability = Number(data.default_probability);
    const threshold = Number(data.threshold);
    const prediction = Number(data.default_prediction);

    // Validate server response
    if (
        !Number.isFinite(probability) ||
        !Number.isFinite(threshold) ||
        ![0, 1].includes(prediction) ||
        probability < 0 || probability > 1 ||
        threshold < 0 || threshold > 1
    ) {
        showError("The prediction API returned invalid data.");
        return;
    }

    const percentage = probability * 100;
    const thresholdPercentage = threshold * 100;

    const isHighRisk = prediction === 1;

    const riskName = isHighRisk ? "High Risk" : "Low Risk";

    const riskColor = isHighRisk ? "#db5361" : "#15966c";

    // Classification
    document.getElementById("riskResult").textContent = riskName;

    document.getElementById("resultDescription").textContent =
        isHighRisk
            ? "The model estimates that this application has a higher probability of credit default."
            : "The model estimates that this application has a lower probability of credit default.";

    document.getElementById("resultTag").textContent =
        isHighRisk
            ? "Probability meets or exceeds the threshold"
            : "Probability is below the threshold";

    document.getElementById("metricDecision").textContent = riskName;

    // Card styling
    resultCard.classList.toggle("high-risk", isHighRisk);

    // Probability values
    document.getElementById("probabilityValue").textContent =
        percentage.toFixed(2) + "%";

    document.getElementById("metricProbability").textContent =
        percentage.toFixed(2) + "%";

    document.getElementById("metricThreshold").textContent =
        thresholdPercentage.toFixed(2) + "%";

    // Circular gauge
    const ring = document.getElementById("probabilityRing");

    const angle = percentage * 3.6;

    ring.style.background = `
        conic-gradient(
            ${riskColor} ${angle}deg,
            #edf0f5 ${angle}deg
        )
    `;

    // Comparison bar
    document.getElementById("probabilityBar").style.width =
        percentage + "%";

    document.getElementById("thresholdMarker").style.left =
        thresholdPercentage + "%";

    document.getElementById("thresholdLabel").textContent =
        "Threshold: " + thresholdPercentage.toFixed(2) + "%";

    // Show result
    resultSection.classList.remove("hidden");

    resultSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// NEW ASSESSMENT
document.getElementById("newAnalysis").addEventListener("click", () => {

    form.reset();

    resultSection.classList.add("hidden");

    hideError();

    document.querySelector(".form-card").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});


// RESET FORM
form.addEventListener("reset", () => {

    resultSection.classList.add("hidden");

    hideError();

});

