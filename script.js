/**
 * Contact Book Application
 * A vanilla JavaScript application for managing contacts with localStorage persistence
 */

class ContactBook {
    constructor() {
        this.contacts = [];
        this.editingIndex = -1;
        this.currentSort = 'none'; // 'none', 'asc', 'desc'
        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        this.loadContactsFromStorage();
        this.bindEvents();
        this.renderContacts();
        this.updateContactCount();
    }

    /**
     * Bind all event listeners
     */
    bindEvents() {
        // Form submission
        document.getElementById('contactForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        // Search functionality
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.handleSearch(e.target.value);
        });

        // Clear search
        document.getElementById('clearSearch').addEventListener('click', () => {
            this.clearSearch();
        });

        // Sort functionality
        document.getElementById('sortBtn').addEventListener('click', () => {
            this.sortContacts();
        });

        // Cancel edit
        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.cancelEdit();
        });

        // Modal events
        document.getElementById('confirmDelete').addEventListener('click', () => {
            this.confirmDelete();
        });

        document.getElementById('cancelDelete').addEventListener('click', () => {
            this.closeDeleteModal();
        });

        // Close modal when clicking outside
        document.getElementById('deleteModal').addEventListener('click', (e) => {
            if (e.target.id === 'deleteModal') {
                this.closeDeleteModal();
            }
        });

        // Real-time validation
        this.bindValidationEvents();
    }

    /**
     * Bind form validation events
     */
    bindValidationEvents() {
        const nameInput = document.getElementById('contactName');
        const phoneInput = document.getElementById('phoneNumber');
        const emailInput = document.getElementById('email');

        nameInput.addEventListener('blur', () => this.validateName());
        phoneInput.addEventListener('blur', () => this.validatePhone());
        emailInput.addEventListener('blur', () => this.validateEmail());

        // Clear errors on input
        nameInput.addEventListener('input', () => this.clearError('nameError'));
        phoneInput.addEventListener('input', () => this.clearError('phoneError'));
        emailInput.addEventListener('input', () => this.clearError('emailError'));
    }

    /**
     * Handle form submission (add or edit contact)
     */
    handleFormSubmit() {
        if (!this.validateForm()) {
            return;
        }

        const formData = this.getFormData();
        
        if (this.editingIndex >= 0) {
            // Update existing contact
            this.contacts[this.editingIndex] = formData;
            this.showToast('Contact updated successfully!');
            this.cancelEdit();
        } else {
            // Add new contact
            this.contacts.push(formData);
            this.showToast('Contact added successfully!');
        }

        this.saveContactsToStorage();
        this.renderContacts();
        this.updateContactCount();
        this.resetForm();
    }

    /**
     * Get form data
     */
    getFormData() {
        return {
            id: Date.now() + Math.random(), // Simple unique ID
            name: document.getElementById('contactName').value.trim(),
            phone: document.getElementById('phoneNumber').value.trim(),
            email: document.getElementById('email').value.trim(),
            createdAt: new Date().toISOString()
        };
    }

    /**
     * Validate the entire form
     */
    validateForm() {
        const nameValid = this.validateName();
        const phoneValid = this.validatePhone();
        const emailValid = this.validateEmail();

        return nameValid && phoneValid && emailValid;
    }

    /**
     * Validate name field
     */
    validateName() {
        const nameInput = document.getElementById('contactName');
        const name = nameInput.value.trim();
        const errorElement = document.getElementById('nameError');

        if (!name) {
            this.showError('nameError', 'Name is required');
            return false;
        }

        if (name.length < 2) {
            this.showError('nameError', 'Name must be at least 2 characters');
            return false;
        }

        if (name.length > 50) {
            this.showError('nameError', 'Name must be less than 50 characters');
            return false;
        }

        this.clearError('nameError');
        return true;
    }

    /**
     * Validate phone field
     */
    validatePhone() {
        const phoneInput = document.getElementById('phoneNumber');
        const phone = phoneInput.value.trim();

        if (!phone) {
            this.showError('phoneError', 'Phone number is required');
            return false;
        }

        const phoneRegex = /^[0-9+\-\s\(\)]+$/;
        if (!phoneRegex.test(phone)) {
            this.showError('phoneError', 'Please enter a valid phone number');
            return false;
        }

        if (phone.replace(/[^0-9]/g, '').length < 10) {
            this.showError('phoneError', 'Phone number must have at least 10 digits');
            return false;
        }

        this.clearError('phoneError');
        return true;
    }

    /**
     * Validate email field
     */
    validateEmail() {
        const emailInput = document.getElementById('email');
        const email = emailInput.value.trim();

        if (!email) {
            this.showError('emailError', 'Email is required');
            return false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showError('emailError', 'Please enter a valid email address');
            return false;
        }

        // Check for duplicate email (excluding current editing contact)
        const duplicate = this.contacts.find((contact, index) => 
            contact.email.toLowerCase() === email.toLowerCase() && index !== this.editingIndex
        );

        if (duplicate) {
            this.showError('emailError', 'This email is already used by another contact');
            return false;
        }

        this.clearError('emailError');
        return true;
    }

    /**
     * Show validation error
     */
    showError(errorId, message) {
        document.getElementById(errorId).textContent = message;
    }

    /**
     * Clear validation error
     */
    clearError(errorId) {
        document.getElementById(errorId).textContent = '';
    }

    /**
     * Reset the form
     */
    resetForm() {
        document.getElementById('contactForm').reset();
        this.clearAllErrors();
    }

    /**
     * Clear all validation errors
     */
    clearAllErrors() {
        ['nameError', 'phoneError', 'emailError'].forEach(errorId => {
            this.clearError(errorId);
        });
    }

    /**
     * Render contacts in the table
     */
    renderContacts() {
        const tbody = document.getElementById('contactsBody');
        const emptyState = document.getElementById('emptyState');
        const table = document.getElementById('contactsTable');

        if (this.contacts.length === 0) {
            tbody.innerHTML = '';
            table.style.display = 'none';
            emptyState.classList.add('visible');
            return;
        }

        table.style.display = 'table';
        emptyState.classList.remove('visible');

        tbody.innerHTML = this.contacts.map((contact, index) => `
            <tr data-id="${contact.id}">
                <td data-label="No.">${index + 1}</td>
                <td data-label="Name" class="contact-name">${this.escapeHtml(contact.name)}</td>
                <td data-label="Phone" class="contact-phone">
                    <a href="tel:${contact.phone}" class="phone-link">${this.escapeHtml(contact.phone)}</a>
                </td>
                <td data-label="Email" class="contact-email">
                    <a href="mailto:${contact.email}" class="email-link">${this.escapeHtml(contact.email)}</a>
                </td>
                <td data-label="Actions" class="actions-cell">
                    <div class="action-buttons">
                        <button class="btn-edit" onclick="contactBook.editContact(${index})" title="Edit contact">
                            ✏️ Edit
                        </button>
                        <button class="btn-delete" onclick="contactBook.showDeleteModal(${index})" title="Delete contact">
                            🗑️ Delete
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    /**
     * Handle search functionality
     */
    handleSearch(searchTerm) {
        const clearBtn = document.getElementById('clearSearch');
        
        if (searchTerm.trim()) {
            clearBtn.classList.add('visible');
            this.filterContacts(searchTerm);
        } else {
            clearBtn.classList.remove('visible');
            this.renderContacts();
        }
    }

    /**
     * Filter contacts based on search term
     */
    filterContacts(searchTerm) {
        const term = searchTerm.toLowerCase();
        const filteredContacts = this.contacts.filter(contact => 
            contact.name.toLowerCase().includes(term) ||
            contact.phone.toLowerCase().includes(term) ||
            contact.email.toLowerCase().includes(term)
        );

        this.renderFilteredContacts(filteredContacts);
    }

    /**
     * Render filtered contacts
     */
    renderFilteredContacts(filteredContacts) {
        const tbody = document.getElementById('contactsBody');
        const emptyState = document.getElementById('emptyState');
        const table = document.getElementById('contactsTable');

        if (filteredContacts.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="no-results">
                        <div class="empty-state">
                            <div class="empty-icon">🔍</div>
                            <h3>No contacts found</h3>
                            <p>Try adjusting your search terms</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filteredContacts.map((contact, index) => {
            const originalIndex = this.contacts.findIndex(c => c.id === contact.id);
            return `
                <tr data-id="${contact.id}">
                    <td data-label="No.">${index + 1}</td>
                    <td data-label="Name" class="contact-name">${this.escapeHtml(contact.name)}</td>
                    <td data-label="Phone" class="contact-phone">
                        <a href="tel:${contact.phone}" class="phone-link">${this.escapeHtml(contact.phone)}</a>
                    </td>
                    <td data-label="Email" class="contact-email">
                        <a href="mailto:${contact.email}" class="email-link">${this.escapeHtml(contact.email)}</a>
                    </td>
                    <td data-label="Actions" class="actions-cell">
                        <div class="action-buttons">
                            <button class="btn-edit" onclick="contactBook.editContact(${originalIndex})" title="Edit contact">
                                ✏️ Edit
                            </button>
                            <button class="btn-delete" onclick="contactBook.showDeleteModal(${originalIndex})" title="Delete contact">
                                🗑️ Delete
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Clear search
     */
    clearSearch() {
        const searchInput = document.getElementById('searchInput');
        const clearBtn = document.getElementById('clearSearch');
        
        searchInput.value = '';
        clearBtn.classList.remove('visible');
        this.renderContacts();
    }

    /**
     * Sort contacts alphabetically
     */
    sortContacts() {
        const sortBtn = document.getElementById('sortBtn');
        
        if (this.currentSort === 'none' || this.currentSort === 'desc') {
            // Sort ascending
            this.contacts.sort((a, b) => a.name.localeCompare(b.name));
            this.currentSort = 'asc';
            sortBtn.innerHTML = '↓ Sort Z-A';
        } else {
            // Sort descending
            this.contacts.sort((a, b) => b.name.localeCompare(a.name));
            this.currentSort = 'desc';
            sortBtn.innerHTML = '↑ Sort A-Z';
        }

        this.saveContactsToStorage();
        this.renderContacts();
        this.showToast('Contacts sorted successfully!');
    }

    /**
     * Edit contact
     */
    editContact(index) {
        const contact = this.contacts[index];
        this.editingIndex = index;

        // Fill form with contact data
        document.getElementById('contactName').value = contact.name;
        document.getElementById('phoneNumber').value = contact.phone;
        document.getElementById('email').value = contact.email;

        // Update form UI
        document.getElementById('submitText').textContent = 'Update Contact';
        document.getElementById('cancelBtn').style.display = 'inline-flex';

        // Scroll to form
        document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });

        // Focus on name field
        document.getElementById('contactName').focus();
    }

    /**
     * Cancel edit mode
     */
    cancelEdit() {
        this.editingIndex = -1;
        this.resetForm();
        document.getElementById('submitText').textContent = 'Add Contact';
        document.getElementById('cancelBtn').style.display = 'none';
    }

    /**
     * Show delete confirmation modal
     */
    showDeleteModal(index) {
        this.deleteIndex = index;
        const modal = document.getElementById('deleteModal');
        modal.classList.add('visible');
    }

    /**
     * Close delete modal
     */
    closeDeleteModal() {
        this.deleteIndex = -1;
        const modal = document.getElementById('deleteModal');
        modal.classList.remove('visible');
    }

    /**
     * Confirm delete
     */
    confirmDelete() {
        if (this.deleteIndex >= 0) {
            this.contacts.splice(this.deleteIndex, 1);
            this.saveContactsToStorage();
            this.renderContacts();
            this.updateContactCount();
            this.showToast('Contact deleted successfully!');
            this.closeDeleteModal();
        }
    }

    /**
     * Update contact count display
     */
    updateContactCount() {
        document.getElementById('contactCount').textContent = this.contacts.length;
    }

    /**
     * Show toast notification
     */
    showToast(message) {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        
        toastMessage.textContent = message;
        toast.classList.add('visible');
        
        setTimeout(() => {
            toast.classList.remove('visible');
        }, 3000);
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Save contacts to localStorage
     */
    saveContactsToStorage() {
        try {
            localStorage.setItem('contactBookContacts', JSON.stringify(this.contacts));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            this.showToast('Error saving contacts');
        }
    }

    /**
     * Load contacts from localStorage
     */
    loadContactsFromStorage() {
        try {
            const saved = localStorage.getItem('contactBookContacts');
            if (saved) {
                this.contacts = JSON.parse(saved);
            }
        } catch (error) {
            console.error('Error loading from localStorage:', error);
            this.contacts = [];
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.contactBook = new ContactBook();
});

// Add some sample data for demonstration (only if no contacts exist)
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if (contactBook.contacts.length === 0) {
            const sampleContacts = [
                {
                    id: 1,
                    name: 'John Doe',
                    phone: '+1 (555) 123-4567',
                    email: 'john.doe@example.com',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 2,
                    name: 'Jane Smith',
                    phone: '+1 (555) 987-6543',
                    email: 'jane.smith@example.com',
                    createdAt: new Date().toISOString()
                },
                {
                    id: 3,
                    name: 'Michael Johnson',
                    phone: '+1 (555) 456-7890',
                    email: 'michael.johnson@example.com',
                    createdAt: new Date().toISOString()
                }
            ];

            // Uncomment the lines below to add sample data
            // contactBook.contacts = sampleContacts;
            // contactBook.saveContactsToStorage();
            // contactBook.renderContacts();
            // contactBook.updateContactCount();
        }
    }, 100);
});