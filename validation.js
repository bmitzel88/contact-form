export function validateForm(data) {
    console.log("Validating...");
    console.log(data);

    // Store error message in an array
    const errors = [];

    // Validate first and last name
    const firstName = data.fname.trim();
    const lastName = data.lname.trim();

    if (firstName === "" || lastName === "") {
        errors.push("First and last name cant be empty");
    }


    // Validate "How We Met" section

    const validMethods = ['friend', 'online', 'other']
    if (!validMethods.includes(data['meet-method'])) {
        errors.push("Method must be one of the options");
    }


    // Check to see if user selected "Please add me to your mailing list"
    if (data['mailing-list']) {
        // Validate email format
        const validFormats = ['HTML', 'Text'];
        if (!validFormats.includes(data.method)) {
           errors.push("Format must be HTML or Text"); 
        }
    }



    // Return reference
    console.log(errors);
    return {
        isValid: errors.length === 0,
        errors
    };
}