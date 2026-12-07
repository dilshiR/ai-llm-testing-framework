export function getChatbotResponse(prompt: string): string {

  if (prompt.toLowerCase().includes("return")) {
    return "Customers can return items within 30 days of purchase.";
  }

  return "Sorry, I don't have information about that.";
}
