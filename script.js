console.log('script.js loaded at', new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' }));

let invoices = [];
let history = JSON.parse(localStorage.getItem('invoices')) || [];
let done = JSON.parse(localStorage.getItem('done')) || [];
let customers = JSON.parse(localStorage.getItem('customers')) || [];
let billNos = JSON.parse(localStorage.getItem('billNos')) || [];
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let currentInvoice = null;
let settings = JSON.parse(localStorage.getItem('settings')) || {
  summaryNumber: '',
  bookers: '',
  supplyMan: ''
};

function updateCustomerList() {
  try {
    const customerList = document.getElementById('customerList');
    const customerListSelect = document.getElementById('mainInvoiceCustomerNameSelectList');
    if (!customerList || !customerListSelect) {
      console.warn('customerList or mainInvoiceCustomerNameSelectList element not found');
      return;
    }
    const options = customers.map(customer => `<option value="${customer}">`).join('');
    customerList.innerHTML = options;
    customerListSelect.innerHTML = options;
    console.log('Updated customer list');
  } catch (e) {
    console.error('Error in updateCustomerList:', e);
    alert('Error updating customer list: ' + e.message);
  }
}

function updateBillNoList(customerName = '') {
  try {
    const billNoList = document.getElementById('billNoList');
    const billNoSelect = document.getElementById('mainInvoiceBillNoSelect');
    if (!billNoList || !billNoSelect) {
      console.warn('billNoList or mainInvoiceBillNoSelect element not found');
      return;
    }
    const allBillNos = [...new Set([...invoices, ...history, ...done].map(inv => inv.billNo))];
    billNoList.innerHTML = allBillNos.map(billNo => `<option value="${billNo}">`).join('');

    let filteredBillNos = allBillNos;
    if (customerName) {
      filteredBillNos = [...invoices, ...history, ...done]
        .filter(inv => inv.customerName.toLowerCase().includes(customerName.toLowerCase()))
        .map(inv => inv.billNo);
    }
    billNoSelect.innerHTML = '<option value="">Select Invoice</option>' + 
      filteredBillNos.map(billNo => `<option value="${billNo}">${billNo}</option>`).join('');
    
    if (filteredBillNos.length === 1) {
      billNoSelect.value = filteredBillNos[0];
    }
    
    console.log(`updateBillNoList: customerName=${customerName}, billNos=${filteredBillNos.join(', ')}`);
  } catch (e) {
    console.error('Error in updateBillNoList:', e);
    alert('Error updating bill number list: ' + e.message);
  }
}

function syncPaymentDetailsFields(customerName) {
  try {
    const customerNameInput = document.getElementById('mainInvoiceCustomerNameSelect');
    const billNoSelect = document.getElementById('mainInvoiceBillNoSelect');
    if (!customerNameInput || !billNoSelect) {
      console.warn('Payment details elements not found');
      return;
    }

    if (customerName && !customers.includes(customerName)) {
      customers.push(customerName);
      localStorage.setItem('customers', JSON.stringify(customers));
      updateCustomerList();
    }
    updateBillNoList(customerName);
    console.log(`syncPaymentDetailsFields: customerName=${customerName}`);
  } catch (e) {
    console.error('Error in syncPaymentDetailsFields:', e);
    alert('Error syncing payment details fields: ' + e.message);
  }
}

function populatePaymentDetails(customerName, billNo) {
  try {
    console.log(`Populating payment details for customer: ${customerName}, billNo: ${billNo}`);
    const billNoSelect = document.getElementById('mainInvoiceBillNoSelect');
    const customerNameInput = document.getElementById('mainInvoiceCustomerNameSelect');
    const receivedAmountInput = document.getElementById('mainInvoiceReceivedAmount');
    const paymentSection = document.getElementById('paymentDetails');
    const mainInvoiceSection = document.getElementById('mainInvoice');

    if (!billNoSelect || !customerNameInput || !receivedAmountInput || !paymentSection || !mainInvoiceSection) {
      console.error('Missing payment details input elements or sections');
      alert('Required elements for payment details not found. Please check the HTML structure.');
      return;
    }

    document.querySelectorAll('.container, .modal').forEach(el => el.style.display = 'none');
    mainInvoiceSection.style.display = 'block';

    billNoSelect.value = billNo;
    customerNameInput.value = customerName;
    receivedAmountInput.value = '';

    setTimeout(() => {
      paymentSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      paymentSection.focus();
    }, 100);

    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.classList.remove('active');
    }

    console.log(`Payment details populated: billNo=${billNo}, customerName=${customerName}`);
  } catch (e) {
    console.error('Error in populatePaymentDetails:', e);
    alert('Error populating payment details: ' + e.message);
  }
}

function updatePendingMessage() {
  try {
    const pendingMessage = document.getElementById('pendingMessage');
    if (!pendingMessage) {
      console.warn('pendingMessage element not found');
      return;
    }
    const allInvoices = [...invoices, ...history];
    const pendingCustomers = allInvoices
      .filter(inv => (inv.pendingAmount || 0) > 0)
      .map((inv, index) => `
        <span 
          class="customer-pending customer-pending-${index % 6}" 
          style="cursor: pointer;" 
          onclick="populatePaymentDetails('${inv.customerName}', '${inv.billNo}')"
        >
          ${inv.customerName} has ${inv.pendingAmount.toFixed(2)} pending
        </span>
      `);
    pendingMessage.querySelector('.marquee').innerHTML = pendingCustomers.length > 0 
      ? `<p>${pendingCustomers.join('   ')}</p>`
      : '<p>No pending amounts.</p>';
    console.log(`updatePendingMessage: ${pendingCustomers.join(', ') || 'No pending amounts'}`);
  } catch (e) {
    console.error('Error in updatePendingMessage:', e);
    alert('Error updating pending message: ' + e.message);
  }
}

function exportCustomerInvoiceToPdf(customerName, billNo) {
  try {
    console.log(`Export to PDF clicked for Customer: ${customerName}, Invoice: ${billNo}`);
    const { jsPDF } = window.jspdf;
    if (!jsPDF) {
      console.error('jsPDF not loaded');
      alert('jsPDF library not loaded');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [297, 210]
    });

    let currentY = 10;

    doc.setFontSize(18);
    doc.text('Noor Distributor JHANG', 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(14);
    doc.text(`Transaction Details for ${customerName} - Invoice ${billNo}`, 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(10);
    doc.text('Developed by SANI HASHMI', 148.5, currentY, { align: 'center' });
    currentY += 15;

    const table = document.getElementById(`transactionTable_${customerName}_${billNo}`);
    if (!table) {
      console.error(`Transaction table for ${customerName}_${billNo} not found`);
      alert('Transaction table not found');
      return;
    }

    doc.autoTable({
      html: `#transactionTable_${customerName}_${billNo}`,
      startY: currentY,
      theme: 'grid',
      headStyles: { fillColor: [0, 0, 255] },
      bodyStyles: { fontSize: 8, cellPadding: 2 },
      margin: { top: 20, right: 10, bottom: 20, left: 10 }
    });

    doc.save(`transaction_${customerName}_${billNo}_${new Date().toLocaleString().replace(/[:/]/g, '-')}.pdf`);
    console.log(`exportCustomerInvoiceToPdf: Exported PDF for ${customerName}, ${billNo}`);
  } catch (e) {
    console.error('Error in exportCustomerInvoiceToPdf:', e);
    alert('Error exporting to PDF: ' + e.message);
  }
}

function calculateTotal() {
  try {
    const rateInput = document.getElementById('mainInvoiceRate');
    const discountInput = document.getElementById('mainInvoiceDiscount');
    const taxInput = document.getElementById('mainInvoiceTax');
    const applyTaxInput = document.getElementById('mainInvoiceApplyTax');
    const amountInput = document.getElementById('mainInvoiceAmount');

    if (!rateInput || !discountInput || !taxInput || !applyTaxInput || !amountInput) {
      console.error('Missing input elements for calculateTotal');
      alert('Missing input fields for calculation');
      return;
    }

    const rate = parseFloat(rateInput.value) || 0;
    const discount = parseFloat(discountInput.value) || 0;
    const taxValue = parseFloat(taxInput.value) || 0;
    const applyTax = applyTaxInput.checked;

    if (applyTax && taxValue !== 0.5 && taxValue !== 1) {
      alert('Advance tax must be 0.5 or 1');
      taxInput.value = '';
      amountInput.value = '';
      return;
    }

    let total = rate;
    total -= total * (discount / 100);
    if (applyTax) {
      total += total * (taxValue / 100);
    }

    amountInput.value = total.toFixed(2);
    console.log(`calculateTotal: rate=${rate}, discount=${discount}, tax=${taxValue}, applyTax=${applyTax}, total=${total.toFixed(2)}`);
  } catch (e) {
    console.error('Error in calculateTotal:', e);
    alert('Error calculating total: ' + e.message);
  }
}

function addMainInvoice() {
  try {
    console.log('Add Item clicked');
    if (!settings.summaryNumber || !settings.bookers || !settings.supplyMan) {
      alert('Please set Khata Number, customer Name, and Recover Man before adding an invoice.');
      return;
    }
    const billNoInput = document.getElementById('mainInvoiceBillNo');
    const customerNameInput = document.getElementById('mainInvoiceCustomerName');
    const discountInput = document.getElementById('mainInvoiceDiscount');
    const rateInput = document.getElementById('mainInvoiceRate');
    const taxInput = document.getElementById('mainInvoiceTax');
    const applyTaxInput = document.getElementById('mainInvoiceApplyTax');
    const amountInput = document.getElementById('mainInvoiceAmount');
    const expInput = document.getElementById('mainInvoiceExp');
    const statusInput = document.getElementById('mainOldFresh');

    if (!billNoInput || !customerNameInput || !rateInput || !taxInput || !applyTaxInput || !amountInput || !expInput || !statusInput) {
      console.error('Missing input elements for addMainInvoice');
      alert('Missing input fields for adding item');
      return;
    }

    const billNo = billNoInput.value.slice(0, 10);
    const customerName = customerNameInput.value;
    const taxValue = taxInput.value || '';
    const applyTax = applyTaxInput.checked || false;
    const tax = applyTax ? (parseFloat(taxValue) || 0) : 0;
    const rate = parseFloat(rateInput.value) || 0;
    const discount = parseFloat(discountInput.value) || 0;
    const amount = amountInput.value;
    const exp = expInput.value;
    const status = statusInput.value;

    if (!billNo || !customerName || !rate) {
      alert('Please fill in all required fields.');
      return;
    }

    if (!customers.includes(customerName)) {
      customers.push(customerName);
      localStorage.setItem('customers', JSON.stringify(customers));
      updateCustomerList();
    }

    if (!billNos.includes(billNo)) {
      billNos.push(billNo);
      localStorage.setItem('billNos', JSON.stringify(billNos));
      updateBillNoList();
    }

    if (!currentInvoice || currentInvoice.billNo !== billNo || currentInvoice.customerName !== customerName) {
      currentInvoice = {
        billNo,
        customerName,
        amount,
        receivedAmount: 0,
        pendingAmount: 0,
        status,
        supplyMan: settings.supplyMan,
        summaryNumber: settings.summaryNumber,
        bookers: settings.bookers,
        timestamp: new Date().toLocaleString(),
        discount,
        rate,
        tax,
        exp
      };
      invoices.push(currentInvoice);
    }

    const invoiceTotal = parseFloat(amount);
    currentInvoice.pendingAmount = invoiceTotal - (currentInvoice.receivedAmount || 0);
    console.log(`addMainInvoice: Added invoice with rate=${rate}, discount=${discount}, tax=${tax}, amount=${amount}, invoiceTotal=${invoiceTotal}, receivedAmount=${currentInvoice.receivedAmount}, pendingAmount=${currentInvoice.pendingAmount}`);
    updateSummaryTable();
    updatePendingMessage();
    updateBillNoList();
    clearMainInvoiceItemForm();
  } catch (e) {
    console.error('Error in addMainInvoice:', e);
    alert('Error adding item: ' + e.message);
  }
}

function saveInvoice() {
  try {
    console.log('Save Invoice clicked');
    if (!currentInvoice) {
      alert('No invoice added.');
      return;
    }
    if (!settings.summaryNumber || !settings.bookers || !settings.supplyMan) {
      alert('Please set Summary Number, Bookers, and Supply Man before saving an invoice.');
      return;
    }
    currentInvoice.summaryNumber = settings.summaryNumber;
    currentInvoice.bookers = settings.bookers;
    currentInvoice.supplyMan = settings.supplyMan;
    const invoiceTotal = parseFloat(currentInvoice.amount);
    currentInvoice.pendingAmount = invoiceTotal - (currentInvoice.receivedAmount || 0);
    if (currentInvoice.pendingAmount === 0) {
      done.push({ ...currentInvoice });
      localStorage.setItem('done', JSON.stringify(done));
    } else {
      history.push({ ...currentInvoice });
      localStorage.setItem('invoices', JSON.stringify(history));
    }
    console.log(`saveInvoice: Invoice ${currentInvoice.billNo} saved to ${currentInvoice.pendingAmount === 0 ? 'done' : 'history'}, total=${invoiceTotal}, receivedAmount=${currentInvoice.receivedAmount}, pendingAmount=${currentInvoice.pendingAmount}`);
    invoices = invoices.filter(inv => inv !== currentInvoice);
    currentInvoice = null;
    updateSummaryTable();
    updateHistoryTable();
    updateDoneTable();
    updateTransactionTable();
    updateDaySummary();
    updatePendingMessage();
    updateBillNoList();
    clearMainInvoiceForm();
    alert('Invoice saved successfully');
  } catch (e) {
    console.error('Error in saveInvoice:', e);
    alert('Error saving invoice: ' + e.message);
  }
}

function addPaymentDetails() {
  try {
    console.log('Add Payment Details clicked');
    const billNoSelect = document.getElementById('mainInvoiceBillNoSelect');
    const customerNameInput = document.getElementById('mainInvoiceCustomerNameSelect');
    const receivedAmountInput = document.getElementById('mainInvoiceReceivedAmount');

    if (!billNoSelect || !customerNameInput || !receivedAmountInput) {
      console.error('Missing input elements for addPaymentDetails');
      alert('Missing input fields for payment details');
      return;
    }

    const billNo = billNoSelect.value;
    const customerName = customerNameInput.value;
    const receivedAmount = parseFloat(receivedAmountInput.value) || 0;

    if (!billNo || !customerName || receivedAmount <= 0) {
      alert('Please select an Invoice Number, enter a Customer Name, and a valid Received Amount.');
      return;
    }

    let invoice = invoices.find(inv => inv.billNo === billNo) || history.find(inv => inv.billNo === billNo);
    if (!invoice) {
      alert('Invoice not found.');
      return;
    }

    if (invoice.customerName !== customerName) {
      alert('Customer Name does not match the selected Invoice Number.');
      return;
    }

    invoice.receivedAmount = (invoice.receivedAmount || 0) + receivedAmount;
    const invoiceTotal = parseFloat(invoice.amount);
    invoice.pendingAmount = invoiceTotal - invoice.receivedAmount;

    if (invoice.pendingAmount < 0) {
      alert('Received Amount exceeds Invoice Total.');
      invoice.receivedAmount -= receivedAmount;
      invoice.pendingAmount = invoiceTotal - invoice.receivedAmount;
      return;
    }

    const transaction = {
      transactionId: `TXN_${Date.now()}`,
      amount: receivedAmount,
      billNo: invoice.billNo,
      customerName: invoice.customerName,
      summaryNumber: invoice.summaryNumber,
      date: new Date().toLocaleString()
    };
    transactions.push(transaction);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    console.log(`addPaymentDetails: Recorded transaction ${transaction.transactionId} with amount=${receivedAmount}`);

    if (invoice.pendingAmount === 0) {
      done.push({ ...invoice, timestamp: new Date().toLocaleString() });
      invoices = invoices.filter(inv => inv.billNo !== billNo);
      history = history.filter(inv => inv.billNo !== billNo);
      localStorage.setItem('done', JSON.stringify(done));
      localStorage.setItem('invoices', JSON.stringify(history));
    } else {
      if (invoices.includes(invoice)) {
        localStorage.setItem('invoices', JSON.stringify(invoices));
      } else {
        localStorage.setItem('invoices', JSON.stringify(history));
      }
    }

    console.log(`addPaymentDetails: billNo=${billNo}, customerName=${customerName}, receivedAmount=${invoice.receivedAmount}, invoiceTotal=${invoiceTotal}, pendingAmount=${invoice.pendingAmount}`);
    updateSummaryTable();
    updateHistoryTable();
    updateDoneTable();
    updateTransactionTable();
    updatePendingMessage();
    updateBillNoList();
    billNoSelect.value = '';
    customerNameInput.value = '';
    receivedAmountInput.value = '';
  } catch (e) {
    console.error('Error in addPaymentDetails:', e);
    alert('Error adding payment details: ' + e.message);
  }
}

function updateSummaryTable() {
  try {
    const tbody = document.getElementById('summaryBody');
    if (!tbody) {
      console.error('summaryBody element not found');
      alert('Summary table body not found');
      return;
    }
    tbody.innerHTML = '';
    let grandTotal = 0;
    let invoiceCount = 0;

    invoices.forEach((invoice, index) => {
      let invoiceTotal = parseFloat(invoice.amount);
      invoice.pendingAmount = invoiceTotal - (invoice.receivedAmount || 0);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${invoice.billNo}</td>
        <td>${invoice.customerName}</td>
        <td>${invoice.discount}</td>
        <td>${invoice.rate}</td>
        <td>${invoice.tax}</td>
        <td>${invoice.amount}</td>
        <td>${invoice.exp}</td>
        <td>${(invoice.receivedAmount || 0).toFixed(2)}</td>
        <td>${(invoice.pendingAmount || 0).toFixed(2)}</td>
        <td>${invoice.status}</td>
        <td>${invoice.supplyMan}</td>
        <td>${invoiceTotal.toFixed(2)}</td>
        <td><button onclick="try { deleteInvoice(${index}); } catch(e) { console.error('Delete Invoice error:', e); alert('Delete Invoice error: ' + e.message); }">Delete</button></td>
      `;
      tbody.appendChild(row);
      const totalRow = document.createElement('tr');
      totalRow.className = 'total-row';
      totalRow.innerHTML = `
        <td colspan="11">Total for Invoice ${invoice.billNo}</td>
        <td>${invoiceTotal.toFixed(2)}</td>
        <td></td>
      `;
      tbody.appendChild(totalRow);
      grandTotal += invoiceTotal;
      invoiceCount++;
    });

    const totalSum = document.getElementById('totalSum');
    const returnCount = document.getElementById('returnCount');
    if (totalSum) totalSum.textContent = grandTotal.toFixed(2);
    if (returnCount) returnCount.textContent = invoiceCount;
    console.log(`updateSummaryTable: grandTotal=${grandTotal}, invoiceCount=${invoiceCount}`);
  } catch (e) {
    console.error('Error in updateSummaryTable:', e);
    alert('Error updating summary table: ' + e.message);
  }
}

function updateHistoryTable() {
  try {
    const tbody = document.getElementById('historyBody');
    if (!tbody) {
      console.error('historyBody element not found');
      alert('History table body not found');
      return;
    }
    tbody.innerHTML = '';
    let grandTotal = 0;
    let invoiceCount = 0;

    history.forEach(invoice => {
      let invoiceTotal = parseFloat(invoice.amount);
      invoice.pendingAmount = invoiceTotal - (invoice.receivedAmount || 0);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${invoice.billNo}</td>
        <td>${invoice.customerName}</td>
        <td>${invoice.discount}</td>
        <td>${invoice.rate}</td>
        <td>${invoice.tax}</td>
        <td>${invoice.amount}</td>
        <td>${invoice.exp}</td>
        <td>${(invoice.receivedAmount || 0).toFixed(2)}</td>
        <td>${(invoice.pendingAmount || 0).toFixed(2)}</td>
        <td>${invoice.status}</td>
        <td>${invoice.supplyMan}</td>
        <td>${invoiceTotal.toFixed(2)}</td>
        <td>${invoice.timestamp}</td>
      `;
      tbody.appendChild(row);
      const totalRow = document.createElement('tr');
      totalRow.className = 'total-row';
      totalRow.innerHTML = `
        <td colspan="11">Total for Invoice ${invoice.billNo}</td>
        <td>${invoiceTotal.toFixed(2)}</td>
        <td></td>
      `;
      tbody.appendChild(totalRow);
      const pendingRow = document.createElement('tr');
      pendingRow.className = 'pending-message-row';
      pendingRow.innerHTML = `
        <td colspan="13" class="pending-message-row">
          ${invoice.pendingAmount > 0 
            ? `This invoice has ${invoice.pendingAmount.toFixed(2)} remaining`
            : 'This invoice is fully paid'}
        </td>
      `;
      tbody.appendChild(pendingRow);
      grandTotal += invoiceTotal;
      invoiceCount++;
    });

    const historyTotalSum = document.getElementById('historyTotalSum');
    const historyReturnCount = document.getElementById('historyReturnCount');
    if (historyTotalSum) historyTotalSum.textContent = grandTotal.toFixed(2);
    if (historyReturnCount) historyReturnCount.textContent = invoiceCount;
    console.log(`updateHistoryTable: grandTotal=${grandTotal}, invoiceCount=${invoiceCount}`);
  } catch (e) {
    console.error('Error in updateHistoryTable:', e);
    alert('Error updating history table: ' + e.message);
  }
}

function updateDoneTable() {
  try {
    const tbody = document.getElementById('doneBody');
    if (!tbody) {
      console.error('doneBody element not found');
      alert('Done table body not found');
      return;
    }
    tbody.innerHTML = '';
    let grandTotal = 0;
    let invoiceCount = 0;

    done.forEach(invoice => {
      let invoiceTotal = parseFloat(invoice.amount);
      invoice.pendingAmount = invoiceTotal - (invoice.receivedAmount || 0);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${invoice.billNo}</td>
        <td>${invoice.customerName}</td>
        <td>${invoice.discount}</td>
        <td>${invoice.rate}</td>
        <td>${invoice.tax}</td>
        <td>${invoice.amount}</td>
        <td>${invoice.exp}</td>
        <td>${(invoice.receivedAmount || 0).toFixed(2)}</td>
        <td>${(invoice.pendingAmount || 0).toFixed(2)}</td>
        <td>${invoice.status}</td>
        <td>${invoice.supplyMan}</td>
        <td>${invoiceTotal.toFixed(2)}</td>
        <td>${invoice.timestamp}</td>
      `;
      tbody.appendChild(row);
      const totalRow = document.createElement('tr');
      totalRow.className = 'total-row';
      totalRow.innerHTML = `
        <td colspan="11">Total for Invoice ${invoice.billNo}</td>
        <td>${invoiceTotal.toFixed(2)}</td>
        <td></td>
      `;
      tbody.appendChild(totalRow);
      grandTotal += invoiceTotal;
      invoiceCount++;
    });

    const doneTotalSum = document.getElementById('doneTotalSum');
    const doneReturnCount = document.getElementById('doneReturnCount');
    if (doneTotalSum) doneTotalSum.textContent = grandTotal.toFixed(2);
    if (doneReturnCount) doneReturnCount.textContent = invoiceCount;
    console.log(`updateDoneTable: grandTotal=${grandTotal}, invoiceCount=${invoiceCount}`);
  } catch (e) {
    console.error('Error in updateDoneTable:', e);
    alert('Error updating done table: ' + e.message);
  }
}

function updateTransactionTable(searchTerm = '') {
  try {
    const tbody = document.getElementById('transactionBody');
    if (!tbody) {
      console.warn('transactionBody element not found');
      alert('Transaction table body not found');
      return;
    }

    tbody.innerHTML = '';
    let transactionCount = 0;
    let grandPendingTotal = 0;

    const allInvoices = [...invoices, ...history];

    // 🔥 STEP 1: FILTER LOGIC (ID + NAME)
    let filteredTransactions = transactions;

    if (searchTerm) {
      searchTerm = searchTerm.toLowerCase();

      filteredTransactions = transactions.filter(txn =>
        txn.transactionId.toLowerCase().includes(searchTerm) ||
        txn.customerName.toLowerCase().includes(searchTerm)
      );
    }

    // 🔥 STEP 2: MATCHED CUSTOMERS NIKALO
    const matchedCustomers = new Set(
      filteredTransactions.map(txn => txn.customerName)
    );

    // 🔥 STEP 3: AGAR SEARCH HAI → POORI CUSTOMER HISTORY SHOW
    if (searchTerm) {
      filteredTransactions = transactions.filter(txn =>
        matchedCustomers.has(txn.customerName)
      );
    }

    // Grand total calculation
    allInvoices.forEach(invoice => {
      invoice.pendingAmount = parseFloat(invoice.amount) - (invoice.receivedAmount || 0);
      grandPendingTotal += invoice.pendingAmount || 0;
    });

    filteredTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));

    const groupedByCustomer = {};

    filteredTransactions.forEach(transaction => {
      if (!groupedByCustomer[transaction.customerName]) {
        groupedByCustomer[transaction.customerName] = {};
      }
      if (!groupedByCustomer[transaction.customerName][transaction.billNo]) {
        groupedByCustomer[transaction.customerName][transaction.billNo] = [];
      }
      groupedByCustomer[transaction.customerName][transaction.billNo].push(transaction);
    });

    // 🔥 DISPLAY
    for (const customerName in groupedByCustomer) {
      const customerHeader = document.createElement('h3');
      customerHeader.textContent = `Item Name: ${customerName}`;
      tbody.appendChild(customerHeader);

      for (const billNo in groupedByCustomer[customerName]) {
        const invoice = allInvoices.find(inv => inv.billNo === billNo && inv.customerName === customerName);

        let runningBalance = invoice ? parseFloat(invoice.amount) : 0;
        let totalReceived = invoice ? (invoice.receivedAmount || 0) : 0;
        let pendingAmount = invoice ? (parseFloat(invoice.amount) - totalReceived) : 0;

        const table = document.createElement('table');
        table.className = 'table';

        table.innerHTML = `
          <thead>
            <tr>
              <th>Transaction ID</th>
              <th>Invoice Number</th>
              <th>Customer Name</th>
              <th>Summary Number</th>
              <th>Tr Amount</th>
              <th>Pending Amount</th>
              <th>Date</th>
            <th>Action</th>
          </thead>
          <tbody></tbody>
        `;

        const tableBody = table.querySelector('tbody');

        groupedByCustomer[customerName][billNo].forEach(transaction => {
          runningBalance -= transaction.amount;
          const transactionPending = runningBalance > 0 ? runningBalance : 0;

          const row = document.createElement('tr');
          row.innerHTML = `
  <td>${transaction.transactionId}</td>
  <td>${transaction.billNo}</td>
  <td>${transaction.customerName}</td>
  <td>${transaction.summaryNumber}</td>
  <td>${transaction.amount.toFixed(2)}</td>
  <td>${transactionPending.toFixed(2)}</td>
  <td>${transaction.date}</td>
  <td>
    <button onclick="deleteTransaction('${transaction.transactionId}')"
      style="background:red;color:white;border:none;padding:5px 10px;cursor:pointer;">
      Delete
    </button>
  </td>
`;
          tableBody.appendChild(row);
          transactionCount++;
        });

        const totalRow = document.createElement('tr');
        totalRow.className = 'total-row';
        totalRow.innerHTML = `
          <td colspan="5">Pending Amount for Invoice ${billNo}</td>
          <td>${pendingAmount.toFixed(2)}</td>
          <td></td>
        `;
        tableBody.appendChild(totalRow);

        tbody.appendChild(table);

        const exportButton = document.createElement('button');
        exportButton.textContent = `Export Invoice ${billNo} to PDF`;
        exportButton.onclick = () => exportCustomerInvoiceToPdf(customerName, billNo);
        tbody.appendChild(exportButton);
      }
    }

    // Grand Total
    const grandTotalRow = document.createElement('tr');
    grandTotalRow.className = 'total-row';
    grandTotalRow.style.fontWeight = 'bold';
    grandTotalRow.innerHTML = `
      <td colspan="5">Grand Total Pending Amount</td>
      <td>${grandPendingTotal.toFixed(2)}</td>
      <td></td>
    `;
    tbody.appendChild(grandTotalRow);

    const transactionCountSpan = document.getElementById('transactionCount');
    if (transactionCountSpan) {
      transactionCountSpan.textContent = transactionCount;
    }

  } catch (e) {
    console.error('Error in updateTransactionTable:', e);
    alert('Error updating transaction table: ' + e.message);
  }
}

function deleteInvoice(index) {
  try {
    console.log('Delete Invoice clicked for index:', index);
    const billNo = invoices[index].billNo;
    invoices.splice(index, 1);
    if (currentInvoice && currentInvoice.billNo === billNo) {
      currentInvoice = null;
    }
    billNos = billNos.filter(bn => bn !== billNo);
    localStorage.setItem('billNos', JSON.stringify(billNos));
    updateSummaryTable();
    updatePendingMessage();
    updateBillNoList();
    updateTransactionTable();
  } catch (e) {
    console.error('Error in deleteInvoice:', e);
    alert('Error deleting invoice: ' + e.message);
  }
}

function setAll() {
  try {
    console.log('Set All button clicked - setting fields');
    const summaryNumberInput = document.getElementById('summaryNumber');
    const bookersInput = document.getElementById('bookers');
    const supplyManInput = document.getElementById('supplyMan');

    if (!summaryNumberInput || !bookersInput || !supplyManInput) {
      console.error('Missing input elements for setAll');
      alert('Missing input fields for setting details');
      return;
    }

    const summaryNumber = summaryNumberInput.value;
    const bookers = bookersInput.value;
    const supplyMan = supplyManInput.value;

    if (!summaryNumber || !bookers || !supplyMan) {
      alert('Please fill in Khata No, Customer Name, and Recover Man.');
      return;
    }

    settings = { summaryNumber, bookers, supplyMan };
    localStorage.setItem('settings', JSON.stringify(settings));

    summaryNumberInput.disabled = true;
    bookersInput.disabled = true;
    supplyManInput.disabled = true;

    invoices.forEach(invoice => {
      invoice.summaryNumber = summaryNumber;
      invoice.bookers = bookers;
      invoice.supplyMan = supplyMan;
      const invoiceTotal = parseFloat(invoice.amount);
      invoice.pendingAmount = invoiceTotal - (invoice.receivedAmount || 0);
      if (invoice.pendingAmount === 0) {
        done.push({ ...invoice });
      } else {
        history.push({ ...invoice });
      }
    });

    localStorage.setItem('invoices', JSON.stringify(history));
    localStorage.setItem('done', JSON.stringify(done));
    invoices = [];
    currentInvoice = null;
    updateSummaryTable();
    updateHistoryTable();
    updateDoneTable();
    updateTransactionTable();
    updateDaySummary();
    updatePendingMessage();
    updateBillNoList();
    console.log('Set All completed - fields disabled');
  } catch (e) {
    console.error('Error in setAll:', e);
    alert('Error setting all details: ' + e.message);
  }
}

function saveToCsv() {
  try {
    console.log('Save to CSV clicked');
    if (invoices.length === 0 && history.length === 0 && done.length === 0) {
      alert('No data to save.');
      return;
    }

    const headers = ['Invoice Bill No', 'Customer Name', 'Discount (%)', 'Invoice Rate', 'Advance Withholding Tax (%)', 'Total Amount', 'Invoice Date', 'Received Amount', 'Pending Amount', 'Status', 'Supply Man', 'Summary Number', 'Bookers', 'Invoice Total', 'Section'];
    const csvRows = [headers.join(',')];

    const allInvoices = [...invoices.map(inv => ({ ...inv, section: 'Current' })), 
                        ...history.map(inv => ({ ...inv, section: 'History' })), 
                        ...done.map(inv => ({ ...inv, section: 'Done' }))];
    allInvoices.forEach(invoice => {
      const row = [
        invoice.billNo,
        invoice.customerName,
        invoice.discount,
        invoice.rate,
        invoice.tax,
        invoice.amount,
        invoice.exp,
        (invoice.receivedAmount || 0).toFixed(2),
        (invoice.pendingAmount || 0).toFixed(2),
        invoice.status,
        invoice.supplyMan,
        invoice.summaryNumber,
        invoice.bookers,
        parseFloat(invoice.amount).toFixed(2),
        invoice.section
      ].map(value => `"${value || ''}"`).join(',');
      csvRows.push(row);
    });

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoices_${new Date().toLocaleDateString()}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  } catch (e) {
    console.error('Error in saveToCsv:', e);
    alert('Error saving to CSV: ' + e.message);
  }
}

function printContent() {
  try {
    console.log('View Invoice clicked');
    const printArea = document.getElementById('printContent');
    if (!printArea) {
      console.error('printContent element not found');
      alert('Print content element not found');
      return;
    }
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            .total-row { font-weight: bold; background-color: #e8e8e8; }
            .pending-message-row { font-style: italic; color: #856404; background-color: #fff3cd; }
            .summary { margin-top: 20px; }
            h1, h2 { text-align: center; }
            .developer-credit { text-align: center; font-size: 12px; color: #555; }
          </style>
        </head>
        <body>
          <h1>Noor Distributor JHANG</h1>
          <h2>GOODS INVOICE</h2>
          <p class="developer-credit">Developed by SANI HASHMI</p>
          ${printArea.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  } catch (e) {
    console.error('Error in printContent:', e);
    alert('Error printing invoice: ' + e.message);
  }
}

function exportToPdf() {
  try {
    console.log('Export to PDF clicked');
    const { jsPDF } = window.jspdf;
    if (!jsPDF) {
      console.error('jsPDF not loaded');
      alert('jsPDF library not loaded');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [297, 210]
    });

    let currentY = 10;

    doc.setFontSize(18);
    doc.text('Noor Distributor JHANG', 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(14);
    doc.text('GOODS INVOICE', 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(10);
    doc.text('Developed by SANI HASHMI', 148.5, currentY, { align: 'center' });
    currentY += 15;

    const table = document.getElementById('summaryBody');
    if (!table) {
      console.error('summaryBody element not found');
      alert('Summary table body not found');
      return;
    }

    doc.autoTable({
      html: '#summaryBody',
      columns: [
        { header: 'Inv Bill No', dataKey: 'billNo' },
        { header: 'Cust Name', dataKey: 'customerName' },
        { header: 'Discount (%)', dataKey: 'discount' },
        { header: 'Invoice Rate', dataKey: 'rate' },
        { header: 'Advance Tax', dataKey: 'tax' },
        { header: 'Total Amount', dataKey: 'amount' },
        { header: 'Inv Date', dataKey: 'exp' },
        { header: 'Received Amount', dataKey: 'receivedAmount' },
        { header: 'Pending Amount', dataKey: 'pendingAmount' },
        { header: 'Status', dataKey: 'status' },
        { header: 'Supply Man', dataKey: 'supplyMan' },
        { header: 'Invoice Total', dataKey: 'invoiceTotal' },
        { header: 'Action', dataKey: 'action' }
      ],
      startY: currentY,
      theme: 'grid',
      headStyles: { fillColor: [200, 200, 200] },
      bodyStyles: { fontSize: 8, cellPadding: 2 },
      margin: { top: 20, right: 10, bottom: 20, left: 10 },
      didDrawPage: function(data) {
        const totalSum = document.getElementById('totalSum');
        const returnCount = document.getElementById('returnCount');
        if (totalSum && returnCount && data.pageNumber === doc.internal.getNumberOfPages()) {
          doc.setFontSize(10);
          doc.text(`Total: ${totalSum.textContent}`, 20, doc.internal.pageSize.height - 20);
          doc.text(`Invoices: ${returnCount.textContent}`, 20, doc.internal.pageSize.height - 15);
        }
      }
    });

    doc.save(`invoices_${new Date().toLocaleDateString()}.pdf`);
    console.log('exportToPdf: Exported PDF');
  } catch (e) {
    console.error('Error in exportToPdf:', e);
    alert('Error exporting to PDF: ' + e.message);
  }
}

function exportHistoryToPdf() {
  try {
    console.log('Export History to PDF clicked');
    const { jsPDF } = window.jspdf;
    if (!jsPDF) {
      console.error('jsPDF not loaded');
      alert('jsPDF library not loaded');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [297, 210]
    });

    let currentY = 10;

    doc.setFontSize(18);
    doc.text('Noor Distributor JHANG', 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(14);
    doc.text('HISTORY INVOICES', 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(10);
    doc.text('Developed by SANI HASHMI', 148.5, currentY, { align: 'center' });
    currentY += 15;

    const table = document.getElementById('historyBody');
    if (!table) {
      console.error('historyBody element not found');
      alert('History table body not found');
      return;
    }

    doc.autoTable({
      html: '#historyBody',
      columns: [
        { header: 'Inv Bill No', dataKey: 'billNo' },
        { header: 'Cust Name', dataKey: 'customerName' },
        { header: 'Discount (%)', dataKey: 'discount' },
        { header: 'Invoice Rate', dataKey: 'rate' },
        { header: 'Advance Tax', dataKey: 'tax' },
        { header: 'Total Amount', dataKey: 'amount' },
        { header: 'Inv Date', dataKey: 'exp' },
        { header: 'Received Amount', dataKey: 'receivedAmount' },
        { header: 'Pending Amount', dataKey: 'pendingAmount' },
        { header: 'Status', dataKey: 'status' },
        { header: 'Supply Man', dataKey: 'supplyMan' },
        { header: 'Invoice Total', dataKey: 'invoiceTotal' },
        { header: 'Timestamp', dataKey: 'timestamp' }
      ],
      startY: currentY,
      theme: 'grid',
      headStyles: { fillColor: [200, 200, 200] },
      bodyStyles: { fontSize: 8, cellPadding: 2 },
      margin: { top: 20, right: 10, bottom: 20, left: 10 },
      didParseCell: function(data) {
        if (data.cell.raw.className === 'pending-message-row') {
          data.cell.styles.fillColor = [255, 243, 205];
          data.cell.styles.textColor = [133, 100, 4];
          data.cell.styles.fontStyle = 'italic';
          data.cell.styles.halign = 'center';
          data.cell.colSpan = 13;
        }
      },
      didDrawPage: function(data) {
        const historyTotalSum = document.getElementById('historyTotalSum');
        const historyReturnCount = document.getElementById('historyReturnCount');
        if (historyTotalSum && historyReturnCount && data.pageNumber === doc.internal.getNumberOfPages()) {
          doc.setFontSize(10);
          doc.text(`Total: ${historyTotalSum.textContent}`, 20, doc.internal.pageSize.height - 20);
          doc.text(`Invoices: ${historyReturnCount.textContent}`, 20, doc.internal.pageSize.height - 15);
        }
      }
    });

    doc.save(`history_invoices_${new Date().toLocaleDateString()}.pdf`);
    console.log('exportHistoryToPdf: Exported History PDF');
  } catch (e) {
    console.error('Error in exportHistoryToPdf:', e);
    alert('Error exporting History to PDF: ' + e.message);
  }
}

function exportDoneToPdf() {
  try {
    console.log('Export Done to PDF clicked');
    const { jsPDF } = window.jspdf;
    if (!jsPDF) {
      console.error('jsPDF not loaded');
      alert('jsPDF library not loaded');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [297, 210]
    });

    let currentY = 10;

    doc.setFontSize(18);
    doc.text('Noor Distributor JHANG', 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(14);
    doc.text('DONE INVOICES', 148.5, currentY, { align: 'center' });
    currentY += 10;
    doc.setFontSize(10);
    doc.text('Developed by SANI HASHMI', 148.5, currentY, { align: 'center' });
    currentY += 15;

    const table = document.getElementById('doneBody');
    if (!table) {
      console.error('doneBody element not found');
      alert('Done table body not found');
      return;
    }

    doc.autoTable({
      html: '#doneBody',
      columns: [
        { header: 'Inv Bill No', dataKey: 'billNo' },
        { header: 'Cust Name', dataKey: 'customerName' },
        { header: 'Discount (%)', dataKey: 'discount' },
        { header: 'Invoice Rate', dataKey: 'rate' },
        { header: 'Advance Tax', dataKey: 'tax' },
        { header: 'Total Amount', dataKey: 'amount' },
        { header: 'Inv Date', dataKey: 'exp' },
        { header: 'Received Amount', dataKey: 'receivedAmount' },
        { header: 'Pending Amount', dataKey: 'pendingAmount' },
        { header: 'Status', dataKey: 'status' },
        { header: 'Supply Man', dataKey: 'supplyMan' },
        { header: 'Invoice Total', dataKey: 'invoiceTotal' },
        { header: 'Timestamp', dataKey: 'timestamp' }
      ],
      startY: currentY,
      theme: 'grid',
      headStyles: { fillColor: [200, 200, 200] },
      bodyStyles: { fontSize: 8, cellPadding: 2 },
      margin: { top: 20, right: 10, bottom: 20, left: 10 },
      didDrawPage: function(data) {
        const doneTotalSum = document.getElementById('doneTotalSum');
        const doneReturnCount = document.getElementById('doneReturnCount');
        if (doneTotalSum && doneReturnCount && data.pageNumber === doc.internal.getNumberOfPages()) {
          doc.setFontSize(10);
          doc.text(`Total: ${doneTotalSum.textContent}`, 20, doc.internal.pageSize.height - 20);
          doc.text(`Invoices: ${doneReturnCount.textContent}`, 20, doc.internal.pageSize.height - 15);
        }
      }
    });

    doc.save(`done_invoices_${new Date().toLocaleDateString()}.pdf`);
    console.log('exportDoneToPdf: Exported Done PDF');
  } catch (e) {
    console.error('Error in exportDoneToPdf:', e);
    alert('Error exporting Done to PDF: ' + e.message);
  }
}

function clearAll() {
  try {
    console.log('Clear All button clicked - enabling fields');
    invoices = [];
    currentInvoice = null;
    settings = { summaryNumber: '', bookers: '', supplyMan: '' };
    localStorage.setItem('settings', JSON.stringify(settings));
    const summaryNumberInput = document.getElementById('summaryNumber');
    const bookersInput = document.getElementById('bookers');
    const supplyManInput = document.getElementById('supplyMan');
    if (summaryNumberInput) summaryNumberInput.value = '';
    if (bookersInput) bookersInput.value = '';
    if (supplyManInput) supplyManInput.value = '';
    if (summaryNumberInput) summaryNumberInput.disabled = false;
    if (bookersInput) bookersInput.disabled = false;
    if (supplyManInput) supplyManInput.disabled = false;
    updateSummaryTable();
    updatePendingMessage();
    updateBillNoList();
    updateTransactionTable();
    clearMainInvoiceForm();
    clearSetAllForm();
    console.log('Clear All completed - fields enabled');
  } catch (e) {
    console.error('Error in clearAll:', e);
    alert('Error clearing all: ' + e.message);
  }
}

function clearHistory() {
  try {
    console.log('Clear History clicked');
    history = [];
    localStorage.setItem('invoices', JSON.stringify(history));
    updateHistoryTable();
    updateDaySummary();
    updatePendingMessage();
    updateBillNoList();
    updateTransactionTable();
  } catch (e) {
    console.error('Error in clearHistory:', e);
    alert('Error clearing history: ' + e.message);
  }
}

function clearDone() {
  try {
    console.log('Clear Done clicked');
    done = [];
    localStorage.setItem('done', JSON.stringify(done));
    updateDoneTable();
    updateDaySummary();
    updatePendingMessage();
    updateBillNoList();
    updateTransactionTable();
  } catch (e) {
    console.error('Error in clearDone:', e);
    alert('Error clearing done: ' + e.message);
  }
}

function shareData() {
  try {
    console.log('Share button clicked');
    if (navigator.share) {
      const totalSum = document.getElementById('totalSum');
      const returnCount = document.getElementById('returnCount');
      if (!totalSum || !returnCount) {
        console.warn('totalSum or returnCount element not found');
        alert('Summary data not found for sharing');
        return;
      }
      const shareText = `Noor Distributor JHANG Invoice Summary\nTotal: ${totalSum.textContent}\nInvoices: ${returnCount.textContent}`;
      navigator.share({
        title: 'Noor Distributor Invoice Summary',
        text: shareText
      }).then(() => console.log('Share successful'))
        .catch(err => console.error('Share failed:', err));
    } else {
      alert('Web Share API not supported in this browser.');
    }
  } catch (e) {
    console.error('Error in shareData:', e);
    alert('Error sharing data: ' + e.message);
  }
}

function handleCustomerInput(e) {
  try {
    const value = e.target.value;
    if (e.target.id === 'mainInvoiceCustomerNameSelect') {
      syncPaymentDetailsFields(value);
    } else {
      if (value && !customers.includes(value)) {
        customers.push(value);
        localStorage.setItem('customers', JSON.stringify(customers));
        updateCustomerList();
      }
      updateBillNoList(value);
    }
    console.log(`handleCustomerInput: customerName=${value}`);
  } catch (e) {
    console.error('Error in handleCustomerInput:', e);
    alert('Error handling customer input: ' + e.message);
  }
}

function handleBillNoInput(e) {
  try {
    const value = e.target.value;
    if (value && !billNos.includes(value)) {
      billNos.push(value);
      localStorage.setItem('billNos', JSON.stringify(billNos));
      updateBillNoList();
    }
    const customerNameInput = document.getElementById('mainInvoiceCustomerNameSelect');
    if (value && customerNameInput) {
      const invoice = [...invoices, ...history, ...done].find(inv => inv.billNo === value);
      customerNameInput.value = invoice ? invoice.customerName : '';
    }
    console.log(`handleBillNoInput: billNo=${value}`);
  } catch (e) {
    console.error('Error in handleBillNoInput:', e);
    alert('Error handling bill number input: ' + e.message);
  }
}

function clearMainInvoiceItemForm() {
  try {
    const billNoInput = document.getElementById('mainInvoiceBillNo');
    const customerNameInput = document.getElementById('mainInvoiceCustomerName');
    const discountInput = document.getElementById('mainInvoiceDiscount');
    const rateInput = document.getElementById('mainInvoiceRate');
    const taxInput = document.getElementById('mainInvoiceTax');
    const applyTaxInput = document.getElementById('mainInvoiceApplyTax');
    const amountInput = document.getElementById('mainInvoiceAmount');
    const expInput = document.getElementById('mainInvoiceExp');
    const statusInput = document.getElementById('mainOldFresh');

    if (billNoInput) billNoInput.value = '';
    if (customerNameInput) customerNameInput.value = '';
    if (discountInput) discountInput.value = '0';
    if (rateInput) rateInput.value = '';
    if (taxInput) taxInput.value = '';
    if (applyTaxInput) applyTaxInput.checked = false;
    if (amountInput) amountInput.value = '';
    if (expInput) expInput.value = '';
    if (statusInput) statusInput.value = 'Credit';
    console.log('Cleared main invoice item form');
  } catch (e) {
    console.error('Error in clearMainInvoiceItemForm:', e);
    alert('Error clearing invoice item form: ' + e.message);
  }
}

function clearMainInvoiceForm() {
  try {
    clearMainInvoiceItemForm();
    currentInvoice = null;
    console.log('Cleared main invoice form');
  } catch (e) {
    console.error('Error in clearMainInvoiceForm:', e);
    alert('Error clearing main invoice form: ' + e.message);
  }
}

function clearSetAllForm() {
  try {
    const summaryNumberInput = document.getElementById('summaryNumber');
    const bookersInput = document.getElementById('bookers');
    const supplyManInput = document.getElementById('supplyMan');
    if (summaryNumberInput) summaryNumberInput.value = '';
    if (bookersInput) bookersInput.value = '';
    if (supplyManInput) supplyManInput.value = '';
    console.log('Cleared set all form');
  } catch (e) {
    console.error('Error in clearSetAllForm:', e);
    alert('Error clearing set all form: ' + e.message);
  }
}

function updateDaySummary() {
  try {
    const daySummary = document.getElementById('daySummary');
    if (!daySummary) {
      console.warn('daySummary element not found');
      return;
    }
    const today = new Date().toLocaleDateString('en-US', { timeZone: 'Asia/Karachi' });
    const todayInvoices = [...history, ...done].filter(inv => 
      new Date(inv.timestamp).toLocaleDateString('en-US', { timeZone: 'Asia/Karachi' }) === today
    );
    const total = todayInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);
    daySummary.innerHTML = `
      <p>Today's Total: <span>${total.toFixed(2)}</span></p>
      <p>Today's Invoices: <span>${todayInvoices.length}</span></p>
    `;
    console.log(`updateDaySummary: total=${total.toFixed(2)}, invoiceCount=${todayInvoices.length}`);
  } catch (e) {
    console.error('Error in updateDaySummary:', e);
    alert('Error updating day summary: ' + e.message);
  }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  try {
    console.log('DOM fully loaded at', new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' }));

    // Initialize form fields
    const summaryNumberInput = document.getElementById('summaryNumber');
    const bookersInput = document.getElementById('bookers');
    const supplyManInput = document.getElementById('supplyMan');
    if (summaryNumberInput) summaryNumberInput.value = settings.summaryNumber;
    if (bookersInput) bookersInput.value = settings.bookers;
    if (supplyManInput) supplyManInput.value = settings.supplyMan;
    if (settings.summaryNumber && settings.bookers && settings.supplyMan) {
      if (summaryNumberInput) summaryNumberInput.disabled = true;
      if (bookersInput) bookersInput.disabled = true;
      if (supplyManInput) supplyManInput.disabled = true;
    }

    // Update tables and lists
    updateCustomerList();
    updateBillNoList();
    updateSummaryTable();
    updateHistoryTable();
    updateDoneTable();
    updateTransactionTable();
    updateDaySummary();
    updatePendingMessage();

    // Add event listeners
    const addItemBtn = document.getElementById('addItemBtn');
    const saveInvoiceBtn = document.getElementById('saveInvoiceBtn');
    const addPaymentBtn = document.getElementById('addPaymentBtn');
    const setAllBtn = document.getElementById('setAllBtn');
    const saveCsvBtn = document.getElementById('saveCsvBtn');
    const viewInvoiceBtn = document.getElementById('viewInvoiceBtn');
    const pdfBtn = document.getElementById('pdfBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    const clearDoneBtn = document.getElementById('clearDoneBtn');
    const shareBtn = document.getElementById('shareBtn');
    const customerNameInput = document.getElementById('mainInvoiceCustomerName');
    const billNoInput = document.getElementById('mainInvoiceBillNo');
    const rateInput = document.getElementById('mainInvoiceRate');
    const discountInput = document.getElementById('mainInvoiceDiscount');
    const taxInput = document.getElementById('mainInvoiceTax');
    const applyTaxInput = document.getElementById('mainInvoiceApplyTax');
    const billNoSelect = document.getElementById('mainInvoiceBillNoSelect');
    const customerNameSelect = document.getElementById('mainInvoiceCustomerNameSelect');
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const navButtons = document.querySelectorAll('.nav-btn');
    const closeAboutBtn = document.getElementById('closeAboutBtn');
    const closePrivacyBtn = document.getElementById('closePrivacyBtn');
    const closeTermsBtn = document.getElementById('closeTermsBtn');

    if (addItemBtn) addItemBtn.addEventListener('click', addMainInvoice);
    if (saveInvoiceBtn) saveInvoiceBtn.addEventListener('click', saveInvoice);
    if (addPaymentBtn) addPaymentBtn.addEventListener('click', addPaymentDetails);
    if (setAllBtn) setAllBtn.addEventListener('click', setAll);
    if (saveCsvBtn) saveCsvBtn.addEventListener('click', saveToCsv);
    if (viewInvoiceBtn) viewInvoiceBtn.addEventListener('click', printContent);
    if (pdfBtn) pdfBtn.addEventListener('click', exportToPdf);
    if (clearAllBtn) clearAllBtn.addEventListener('click', clearAll);
    if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', clearHistory);
    if (clearDoneBtn) clearDoneBtn.addEventListener('click', clearDone);
    if (shareBtn) shareBtn.addEventListener('click', shareData);
    if (customerNameInput) customerNameInput.addEventListener('input', handleCustomerInput);
    if (billNoInput) billNoInput.addEventListener('input', handleBillNoInput);
    if (rateInput) rateInput.addEventListener('input', calculateTotal);
    if (discountInput) discountInput.addEventListener('input', calculateTotal);
    if (taxInput) taxInput.addEventListener('input', calculateTotal);
    if (applyTaxInput) applyTaxInput.addEventListener('change', calculateTotal);
    if (billNoSelect) billNoSelect.addEventListener('change', handleBillNoInput);
    if (customerNameSelect) customerNameSelect.addEventListener('input', handleCustomerInput);

    if (menuToggle && sidebar) {
      menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
        console.log('Sidebar toggled');
      });
    }

    if (navButtons) {
      navButtons.forEach(button => {
        button.addEventListener('click', () => {
          const section = button.getAttribute('data-section');
          document.querySelectorAll('.container, .modal').forEach(el => el.style.display = 'none');
          const target = document.getElementById(section);
          if (target) {
            target.style.display = 'block';
            console.log(`Navigated to section: ${section}`);
          }
          if (sidebar) sidebar.classList.remove('active');
        });
      });
    }

    if (closeAboutBtn) {
      closeAboutBtn.addEventListener('click', () => {
        const aboutModal = document.getElementById('aboutModal');
        if (aboutModal) aboutModal.style.display = 'none';
        console.log('About modal closed');
      });
    }

    if (closePrivacyBtn) {
      closePrivacyBtn.addEventListener('click', () => {
        const privacyModal = document.getElementById('privacyModal');
        if (privacyModal) privacyModal.style.display = 'none';
        console.log('Privacy modal closed');
      });
    }

    if (closeTermsBtn) {
      closeTermsBtn.addEventListener('click', () => {
        const termsModal = document.getElementById('termsModal');
        if (termsModal) termsModal.style.display = 'none';
        console.log('Terms modal closed');
      });
    }

    console.log('Event listeners set up');
  } catch (e) {
    console.error('Error in DOMContentLoaded:', e);
    alert('Error initializing application: ' + e.message);
  }
});

function searchTransaction() {
  const searchId = document.getElementById('searchTransactionId').value;
  updateTransactionTable(searchId);
}
function showSuggestions() {
  const input = document.getElementById('searchTransactionId').value.toLowerCase();
  const box = document.getElementById('suggestionBox');

  box.innerHTML = '';

  if (!input) {
    box.style.display = 'none';
    updateTransactionTable(); // show all
    return;
  }

  let results = [];

  transactions.forEach(txn => {
    if (
      txn.transactionId.toLowerCase().includes(input) ||
      txn.customerName.toLowerCase().includes(input)
    ) {
      results.push({
        id: txn.transactionId,
        name: txn.customerName
      });
    }
  });

  // ❌ duplicate remove
  const unique = [];
  const seen = new Set();

  results.forEach(r => {
    const key = r.id + r.name;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(r);
    }
  });

  // 🔥 suggestions show
  unique.slice(0, 10).forEach(item => {
    const div = document.createElement('div');
    div.style.padding = '8px';
    div.style.cursor = 'pointer';
    div.style.borderBottom = '1px solid #eee';

    div.innerHTML = `
      <strong>${item.id}</strong> - ${item.name}
    `;

    div.onclick = () => {
      document.getElementById('searchTransactionId').value = item.id;
      box.style.display = 'none';
      updateTransactionTable(item.id);
    };

    box.appendChild(div);
  });

  box.style.display = 'block';
}
function deleteTransaction(transactionId) {
  try {
    const confirmDelete = confirm('Are you sure you want to delete this transaction?');

    if (!confirmDelete) return;

    // 🔥 remove from array
    transactions = transactions.filter(txn => txn.transactionId !== transactionId);

    // 🔥 update localStorage
    localStorage.setItem('transactions', JSON.stringify(transactions));

    // 🔥 refresh table
    updateTransactionTable();

    console.log('Deleted:', transactionId);

  } catch (e) {
    console.error('Delete error:', e);
    alert('Error deleting transaction: ' + e.message);
  }
}
