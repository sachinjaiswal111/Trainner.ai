import { toast } from "./toast";

// Clipboard writes reject on insecure origins / unfocused documents - one
// definition of the failure case so users never think a failed copy worked.
export async function copyToClipboard(text: string, label = "Copied"): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label);
  } catch {
    toast.error("Couldn't copy - please copy it manually");
  }
}
