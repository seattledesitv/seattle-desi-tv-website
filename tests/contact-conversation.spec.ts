import {test,expect} from "@playwright/test";
test("Studio composes and sends without opening an email app; history shows accepted email",async({page})=>{
 await page.goto("/contact-conversation-preview");
 await expect(page.getByText("applicant@example.com",{exact:false}).first()).toBeVisible();
 await expect(page.getByText("No messages yet.",{exact:false})).toBeVisible();
 await page.getByRole("textbox",{name:"Message *",exact:true}).fill("Welcome to Seattle Desi TV. Please send your availability.");
 await page.getByRole("button",{name:"Send response email",exact:true}).click();
 await expect(page.getByLabel("Conversation history").getByText("Welcome to Seattle Desi TV.",{exact:false})).toBeVisible();
 await expect(page.getByText("Sent · accepted by email provider",{exact:false})).toBeVisible();
 await expect(page.getByRole("textbox",{name:"Message *",exact:true})).toBeEmpty();
});
test("an interrupted send retries the same saved message without duplicate history",async({page})=>{
 await page.goto("/contact-conversation-preview");
 await page.getByRole("textbox",{name:"Message *",exact:true}).fill("Hello applicant, please confirm your onboarding time.");
 await page.getByRole("button",{name:"Simulate interrupted send"}).click();
 await page.getByRole("button",{name:"Send response email",exact:true}).click();
 await expect(page.getByRole("alert")).toContainText("Connection interrupted");
 await page.getByRole("button",{name:"Retry unchanged message"}).click();
 await expect(page.getByLabel("Conversation history").locator("article")).toHaveCount(1);
});
test("private website reply is saved and displayed in the same conversation",async({page})=>{
 const messages=[{id:"one",direction:"outbound",subject:"Welcome",body_html:"<p>Can you join our onboarding call?</p>",created_at:"2026-12-06T10:00:00Z"}];
 await page.route("**/api/contact-conversation",async route=>{
  const input=route.request().postDataJSON();
  expect(route.request().headers().authorization).toBe("Bearer "+"a".repeat(64));
  if(input.action==="reply")messages.push({id:input.message_id,direction:"inbound",subject:"Website reply",body_html:"<p>"+input.message+"</p>",created_at:"2026-12-06T11:00:00Z"});
  await route.fulfill({json:{request:{interest:"Volunteer",message:"I would like to join."},messages}});
 });
 await page.goto("/contact-reply-preview#key="+"a".repeat(64));
 await expect(page.getByText("Can you join our onboarding call?")).toBeVisible();
 await page.getByRole("textbox",{name:"Your reply"}).fill("Yes, I can join on Saturday.");
 await page.getByRole("button",{name:"Send reply",exact:true}).click();
 await expect(page.getByRole("status")).toContainText("Your reply was saved");
 await expect(page.getByLabel("Conversation history").getByText("Yes, I can join on Saturday.")).toBeVisible();
});
test("expired reply links do not show conversation or send controls",async({page})=>{
 await page.route("**/api/contact-conversation",route=>route.fulfill({status:400,json:{error:"This reply link is invalid or expired."}}));
 await page.goto("/contact-reply-preview#key="+"a".repeat(64));
 await expect(page.getByRole("alert")).toContainText("invalid or expired");
 await expect(page.getByRole("button",{name:"Send reply",exact:true})).toHaveCount(0);
});
