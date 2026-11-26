import apiClient from '../api/client';

export const transactionService = {
  async getMyTransactions({ page = 1, limit = 15, type = null } = {}) {
    let url = `/transactions/my-history?page=${page}&limit=${limit}`;
    if (type && type !== 'ALL') {
      url += `&type=${type}`;
    }
    const response = await apiClient.get(url);
    return response.data;
  },

  async getTransactionDetails(transactionId) {
    const response = await apiClient.get(`/transactions/${transactionId}`);
    return response.data.transaction;
  },

  async downloadReceiptPdf(transactionId) {
    const blobData = await apiClient.get(`/transactions/${transactionId}/receipt/pdf`, {
      responseType: 'blob',
    });
    const blobUrl = window.URL.createObjectURL(new Blob([blobData], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', `ApexBank_Receipt_${transactionId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
    return true;
  },
};

export default transactionService;
