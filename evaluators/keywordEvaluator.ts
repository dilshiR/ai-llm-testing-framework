export function evaluateKeyword(
    response: string,
    expectedKeyword: string
): boolean {

    return response.toLowerCase().includes(expectedKeyword.toLowerCase());

}