// People in office. Update this file when someone changes, then change CHECKED.
// Official answers: https://www.uscis.gov/citizenship/testupdates
// DUE: the new House elects a Speaker on January 3, 2027. Update question 30 after the vote.
const CHECKED = "December 28, 2026";
const OFFICIALS = {
  30: { accepted: ["(Mike) Johnson"], right: ["Mike Johnson"], wrong: ["Kevin McCarthy", "Nancy Pelosi", "John Thune", "Chuck Schumer"] },
  38: { accepted: ["(Donald) Trump"], right: ["Donald Trump"], wrong: ["Joe Biden", "Barack Obama", "JD Vance", "George W. Bush"] },
  39: { accepted: ["(JD) Vance"], right: ["JD Vance"], wrong: ["Kamala Harris", "Mike Pence", "Marco Rubio", "Joe Biden"] },
  57: { accepted: ["(John) Roberts", "John G. Roberts, Jr."], right: ["John Roberts"], wrong: ["Clarence Thomas", "Samuel Alito", "Elena Kagan", "William Rehnquist"] }
};
