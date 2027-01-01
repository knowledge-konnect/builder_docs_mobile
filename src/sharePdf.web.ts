// Only for trying the app in a browser: opens the page, without a PDF
export async function sharePdf(page: string) {
  window.open(URL.createObjectURL(new Blob([page], { type: 'text/html' })));
}
