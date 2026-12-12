(() => {
  'use strict';
  const consent = `<div id="consent-scroll">
      <h2>Consent form</h2>
      <p>Thank you for considering taking part in this study. We appreciate your time and effort. In this study, we will ask you to watch an illustrated example and four stories about each of four characters. After each story, you will answer two questions by choosing a picture of a person or an object. You will then answer one yes-or-no question about the story. There are no right or wrong answers. At the end, we will ask optional questions about your age, gender, race, and ethnicity. Please allow about 10–12 minutes. If you were recruited through a participant platform, the study listing gives the payment or credit for taking part. We do not anticipate any risks from participating in this research. While you will not directly benefit from taking part in this research study, we hope society and the scientific community will benefit from the knowledge gained about human psychology and judgment.</p>
      <p>Your participation is voluntary and you can stop at any time. If you are at least 18 years old, choose ‘I agree’ to continue. If you do not wish to participate, choose ‘I do not agree’ or close the browser window.</p>
      <p>We do not ask for your name, email address, or other contact information in the study. The Explanation Lab stores your responses along with the participant and session identifiers supplied by your recruiting platform, if applicable, so we can record your participation. We anticipate that participation presents no greater risk than everyday use of the Internet. There is always a possibility of unauthorized access when information is shared over the Internet.</p>
      <p>If you have any questions about the research study, please contact Shaun Nichols (sbn44@cornell.edu) at Cornell University. If you have any questions or concerns regarding your rights as a subject in this study, you may contact the Institutional Review Board (IRB) for Human Participants at 607-255-5138 or access their website at <a href="http://www.irb.cornell.edu" target="_blank" rel="noopener">http://www.irb.cornell.edu</a>. You may also report your concerns or complaints anonymously through Ethicspoint online at <a href="http://www.hotline.cornell.edu" target="_blank" rel="noopener">www.hotline.cornell.edu</a> or by calling toll free at 1-866-293-3077. Ethicspoint is an independent organization that serves as a liaison between the University and the person bringing the complaint so that anonymity can be ensured.</p>
      <p>Taking part in this study is voluntary. You can stop at any time. Withdrawal or refusal to participate will not result in any penalty. You do not waive any legal rights or release any agent from liability for negligence by consenting to participate.</p>
      <p>If you consent to take part in this survey, please indicate so below.</p>
    </div>`;
  const DEMOGRAPHIC_FIELDS = ["age", "gender", "race", "ethnicity"];

  const demographics = (() => {
    function choices(name, label, options) {
      const responses = [...options, "Prefer not to answer"].map(option =>
        `<label><input type="radio" name="${name}" value="${option}"> ${option}</label>`
      ).join("");
      return `<fieldset><legend>${label}</legend><div class="demographic-options">${responses}</div></fieldset>`;
    }

    return `<section class="demographics" aria-labelledby="demographics-heading">
    <h1 id="demographics-heading" tabindex="-1">Demographic information</h1>
    <p>You’ve completed all the stories. These last questions are optional.</p>
    <div class="demographics-fields">
      <div class="demographics-age">
        <label for="demographic-age">Age in years</label>
        <input id="demographic-age" name="age" type="number" min="18" max="120" step="1" inputmode="numeric">
      </div>
      ${choices("gender", "Gender", ["Female", "Male", "Non-binary", "Another gender"])}
      ${choices("race", "Race", [
        "White", "Black or African American", "American Indian or Alaska Native", "Asian",
        "Native Hawaiian or Pacific Islander", "Multiracial or mixed", "Another race"
      ])}
      ${choices("ethnicity", "Ethnicity", ["Hispanic or Latino", "Not Hispanic or Latino"])}
    </div>
  </section>`;
  })();

  Object.assign(globalThis.CausationPilot, {consent, demographics, DEMOGRAPHIC_FIELDS});
})();
