import * as cheerio from "cheerio";
import fs from "fs";
import path from "path";

interface FormFieldOption {
  value: string;
  label: string;
}

interface RadioOrCheckboxField {
  type: "radio" | "checkbox";
  name: string;
  label: string;
  options: FormFieldOption[];
}

interface OtherField {
  type: string;
  name: string;
  placeholder: string;
  required: boolean;
  label: string;
}

export type FormField = RadioOrCheckboxField | OtherField;

// Reads the form's fields from public/form.html.
export function getFormFields(): FormField[] {
  const htmlFilePath = path.join(process.cwd(), "public", "form.html");
  const htmlContent = fs.readFileSync(htmlFilePath, "utf-8");
  const $ = cheerio.load(htmlContent);

  const formFields: FormField[] = [];

  $("input, textarea").each((_, element) => {
    const type = $(element).attr("type") || "textarea";
    const name = $(element).attr("name") || "";
    const placeholder = $(element).attr("placeholder") || "";
    const required = $(element).prop("required");
    const label = $(element).closest(".question-container").find(".question-label").text().trim();

    if (type === "radio" || type === "checkbox") {
      const existingField = formFields.find((field) => field.name === name);
      if (existingField) {
        if ("options" in existingField) {
          existingField.options.push({
            value: $(element).attr("value") || "",
            label: $(element).parent().text().trim(),
          });
        }
      } else {
        formFields.push({
          type,
          name,
          label,
          options: [
            {
              value: $(element).attr("value") || "",
              label: $(element).parent().text().trim(),
            },
          ],
        });
      }
    } else {
      formFields.push({ type, name, placeholder, required: !!required, label });
    }
  });

  return formFields;
}
