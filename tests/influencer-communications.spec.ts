import {test,expect} from "@playwright/test";
test("select all includes eligible influencers and allows individual exclusions",async({page})=>{
 await page.goto("/influencer-preview");
 await page.getByRole("button",{name:"Select all",exact:true}).click();
 await expect(page.getByTestId("selected")).toHaveText("one,two");
 await expect(page.getByRole("checkbox",{name:"Include Opted Out"})).toBeDisabled();
 await page.getByRole("checkbox",{name:"Include Ravi"}).uncheck();
 await expect(page.getByTestId("selected")).toHaveText("one");
 await page.getByRole("button",{name:"Clear selection"}).click();
 await expect(page.getByTestId("selected")).toBeEmpty();
});
test("an admin can upload a photo, edit the profile and save directory order",async({page})=>{
 await page.goto("/influencer-preview");
 await page.getByLabel("Display name",{exact:true}).fill("Updated Creator");
 await page.getByLabel("Contact email",{exact:true}).fill("creator@example.com");
 await page.getByLabel("Directory order").fill("2");
 await page.getByLabel("Upload or replace photo").setInputFiles({name:"portrait.png",mimeType:"image/png",buffer:Buffer.from("image-fixture")});
 await page.getByRole("button",{name:"Save profile",exact:true}).click();
 await expect(page.getByTestId("saved-profile")).toContainText('"photo_url":"https://example.com/profile.jpg"');
 await expect(page.getByTestId("saved-profile")).toContainText('"display_order":2');
});
test("communication rich text retains inserted image alongside formatted text",async({page})=>{
 await page.goto("/influencer-preview");
 await page.getByRole("textbox",{name:"Message *",exact:true}).click();
 await page.getByRole("button",{name:"Bold",exact:true}).click();
 await page.keyboard.type("Community update");
 await page.getByLabel("Insert image",{exact:true}).setInputFiles({name:"update.png",mimeType:"image/png",buffer:Buffer.from("image-fixture")});
 await expect(page.getByTestId("email-body")).toContainText("<strong>");
 await expect(page.getByTestId("email-body")).toContainText('https://example.com/photo.jpg');
});
