import {test,expect} from "@playwright/test";
test("onboarding handoff reviews chosen team recipients and sends only selected requests",async({page})=>{
 await page.goto("/contact-forward-preview");
 await expect(page.getByText("2 selected request(s)",{exact:true})).toBeVisible();
 await page.getByRole("checkbox",{name:"Send to Onboarding Lead (onboarding@example.com)"}).check();
 await page.getByLabel("Handoff note (optional)").fill("Please call them this week.");
 await page.getByRole("button",{name:"Review email",exact:true}).click();
 await expect(page.getByLabel("Onboarding email preview")).toContainText("Please call them this week.");
 await expect(page.getByLabel("Onboarding email preview")).toContainText("First Applicant");
 await expect(page.getByLabel("Onboarding email preview")).toContainText("Second Applicant");
 await expect(page.getByLabel("Onboarding email preview")).not.toContainText("Unselected Applicant");
 await expect(page.getByLabel("Onboarding email preview")).toContainText("+14255550123");
 await page.getByRole("button",{name:"Send onboarding email",exact:true}).click();
 await expect(page.getByTestId("forward-result")).toContainText('"to":["onboarding@example.com"]');
 await expect(page.getByTestId("forward-result")).not.toContainText("applicant@example.com");
});
test("recipient selection and a successful preview are required before sending",async({page})=>{
 await page.goto("/contact-forward-preview");
 await expect(page.getByRole("button",{name:"Review email",exact:true})).toBeDisabled();
 await page.getByRole("checkbox",{name:"Send to Onboarding Lead (onboarding@example.com)"}).check();
 await page.getByRole("button",{name:"Review email",exact:true}).click();
 await page.getByRole("button",{name:"Back to editing",exact:true}).click();
 await expect(page.getByRole("button",{name:"Send onboarding email",exact:true})).toHaveCount(0);
});
test("a failed send keeps the reviewed email available for retry",async({page})=>{
 await page.goto("/contact-forward-preview");
 await page.getByRole("button",{name:"Simulate send failure",exact:true}).click();
 await page.getByRole("checkbox",{name:"Send to Onboarding Lead (onboarding@example.com)"}).check();
 await page.getByRole("button",{name:"Review email",exact:true}).click();
 await page.getByRole("button",{name:"Send onboarding email",exact:true}).click();
 await expect(page.getByRole("alert")).toContainText("Delivery interrupted");
 await expect(page.getByRole("button",{name:"Send onboarding email",exact:true})).toBeEnabled();
});
