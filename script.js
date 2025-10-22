
class JobApplicationTracker {
    constructor() {
        this.applications = this.loadApplications();
        this.currentEditingId = null;
        this.initializeEventListeners();
        this.updateStats();
        this.renderApplications();
    }

    initializeEventListeners() {
        document.getElementById('addApplicationBtn').addEventListener('click', () => this.openModal());
        
        document.getElementById('closeModal').addEventListener('click', (e) => { e.preventDefault(); this.closeModal(); });
        document.getElementById('cancelBtn').addEventListener('click', () => this.closeModal());
        document.getElementById('applicationForm').addEventListener('submit', (e) => this.handleFormSubmit(e));
        document.getElementById('status').addEventListener('change', () => this.toggleOfferFields());
        document.getElementById('searchInput').addEventListener('input', () => this.renderApplications());
        document.getElementById('statusFilter').addEventListener('change', () => this.renderApplications());
        document.getElementById('applicationModal').addEventListener('click', (e) => { if(e.target.id==='applicationModal') this.closeModal(); });
    }

    loadApplications() {
        const saved = localStorage.getItem('kedgeJobApplications');
        return saved ? JSON.parse(saved) : [];
    }

    saveApplications() { localStorage.setItem('kedgeJobApplications', JSON.stringify(this.applications)); }

    clear() {
        if(confirm('Are you sure you want to delete ALL applications?')) {
            this.applications=[];
            this.saveApplications();
            this.updateStats();
            this.renderApplications();
        }
    }

    toggleOfferFields() {
        const status = document.getElementById('status').value;
        const offerDetails = document.getElementById('offerDetailsGroup');
        if(status==='Offer'){ offerDetails.classList.remove('hidden'); } 
        else { offerDetails.classList.add('hidden'); document.getElementById('offerSalary').value=''; document.getElementById('offerDeadline').value=''; }
    }

    openModal(id = null) {
        const application = id ? this.applications.find(a => a.id == id) : null;
        this.currentEditingId = application ? application.id : null;
        document.getElementById('modalTitle').textContent = application ? 'Edit Application' : 'Add Application';

        const fields = ['companyName','jobTitle','jobUrl','applicationDate','status','notes','offerSalary','offerDeadline'];
        
        if (application) {
            fields.forEach(f => document.getElementById(f).value = application[f] || '');
        } else {
            document.getElementById('applicationForm').reset();
            document.getElementById('status').value = 'Applied';
            document.getElementById('applicationDate').value = new Date().toISOString().split('T')[0];
        }

        this.toggleOfferFields();
        document.getElementById('applicationModal').classList.add('show');
    }

    closeModal() { document.getElementById('applicationModal').classList.remove('show'); this.currentEditingId = null; document.getElementById('applicationForm').reset(); }

    handleFormSubmit(e) {
        e.preventDefault();
        const status = document.getElementById('status').value;
        const appData = {
            id: String(this.currentEditingId || Date.now()), 
            companyName: document.getElementById('companyName').value.trim(),
            jobTitle: document.getElementById('jobTitle').value.trim(),
            jobUrl: document.getElementById('jobUrl').value.trim(),
            applicationDate: document.getElementById('applicationDate').value,
            status: status,
            notes: document.getElementById('notes').value.trim(),
            offerSalary: status === 'Offer' ? document.getElementById('offerSalary').value.trim() : null,
            offerDeadline: status === 'Offer' ? document.getElementById('offerDeadline').value : null
        };

        if(this.currentEditingId){
            const index = this.applications.findIndex(a => a.id == this.currentEditingId);
            if(index!==-1) this.applications[index] = appData;
        } else {
            this.applications.unshift(appData); 
        }

        this.saveApplications();
        this.updateStats();
        this.renderApplications();
        this.closeModal();
    }

    updateStats() {
        const applications = this.applications || [];
        const total = applications.length;
        const active = applications.filter(a=>a.status==='Applied' || a.status==='Interview').length;
        const interviews = applications.filter(a=>a.status==='Interview').length;
        const offers = applications.filter(a=>a.status==='Offer').length;
        const rejected = applications.filter(a=>a.status==='Rejected').length;

        document.getElementById('totalApplications').textContent = total;
        document.getElementById('activeApplications').textContent = active;
        document.getElementById('interviews').textContent = interviews;
        document.getElementById('offers').textContent = offers;
        document.getElementById('rejected').textContent = rejected;
    }

    renderApplications() {
        const grid = document.getElementById('applicationsGrid');
        const emptyState = document.getElementById('emptyState');
        grid.innerHTML = '';

        let appsToShow = [...this.applications];
        const search = document.getElementById('searchInput').value.toLowerCase();
        const statusFilter = document.getElementById('statusFilter').value;

        if(search){
            appsToShow = appsToShow.filter(a =>
                (a.companyName && a.companyName.toLowerCase().includes(search)) ||
                (a.jobTitle && a.jobTitle.toLowerCase().includes(search)) ||
                (a.notes && a.notes.toLowerCase().includes(search)) ||
                (a.offerSalary && a.offerSalary.toString().includes(search))
            );
        }

        if(statusFilter){
            appsToShow = appsToShow.filter(a => a.status===statusFilter);
        }

        if(appsToShow.length===0){ emptyState.style.display='block'; return; }
        else { emptyState.style.display='none'; }

        appsToShow.forEach(app => {
            const card = document.createElement('div');
            card.className = `application-card status-${app.status.toLowerCase()}`;
            
            const formattedSalary = app.offerSalary ? new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(app.offerSalary) : '';

            card.innerHTML = `
                <div class="card-header">
                    <div>
                        <div class="company-name">${app.companyName}</div>
                        <div class="job-title">${app.jobTitle}</div>
                    </div>
                    <div class="status-badge status-${app.status.toLowerCase()}">${app.status}</div>
                </div>
                <div class="card-body">
                    ${app.jobUrl ? `<a href="${app.jobUrl}" target="_blank" class="job-url"><i class="fa-solid fa-link"></i> Job Posting</a>` : ''}
                    <div class="application-date"><i class="fa-solid fa-calendar-days"></i> Applied: ${app.applicationDate}</div>
                    
                    ${app.status === 'Offer' && app.offerSalary ? `
                        <div class="offer-details">
                            <i class="fa-solid fa-money-bill-wave"></i> ${formattedSalary} 
                            ${app.offerDeadline ? ` (Deadline: ${app.offerDeadline})` : ''}
                        </div>
                    ` : ''}
                    
                    ${app.notes ? `<div class="notes">${app.notes}</div>` : ''}
                </div>
                <div class="card-actions">
                    <button class="btn btn-sm btn-primary" onclick="app.openModal('${app.id}')"><i class="fas fa-edit"></i> Edit</button>
                    <button class="btn btn-sm btn-danger" onclick="app.delete('${app.id}')"><i class="fas fa-trash"></i> Delete</button>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    delete(id){
        if(confirm('Are you sure you want to delete this application?')){
            this.applications = this.applications.filter(a => a.id != id);
            this.saveApplications();
            this.updateStats();
            this.renderApplications();
        }
    }
}

const app = new JobApplicationTracker();

if (!localStorage.getItem('kedgeJobApplications') || localStorage.getItem('kedgeJobApplications') === '[]') {
    const sampleData = [
        { id: '1706014400000', companyName: 'KEDGE Business School', jobTitle: 'Senior Software Engineer', jobUrl: 'https://www.kedge.edu/jobs', applicationDate: '2024-01-23', status: 'Interview', notes: 'First round technical interview scheduled for Monday. Need to study algorithms.', offerSalary: null, offerDeadline: null },
        { id: '1705600000000', companyName: 'LVMH', jobTitle: 'Financial Analyst Intern', jobUrl: 'https://lvmh.com/careers', applicationDate: '2024-02-15', status: 'Applied', notes: 'Applied through the school portal. Followed up with a recruiter on LinkedIn.', offerSalary: null, offerDeadline: null },
        { id: '1705000000000', companyName: 'Capgemini', jobTitle: 'Project Management Trainee', jobUrl: '', applicationDate: '2024-03-01', status: 'Offer', notes: 'Received a verbal offer! Salary negotiation pending.', offerSalary: '45000', offerDeadline: '2025-11-15' },
        { id: '1704000000000', companyName: 'BNP Paribas', jobTitle: 'Data Science Internship', jobUrl: 'https://bnpparibas.com/jobs', applicationDate: '2024-01-05', status: 'Rejected', notes: 'They went with an internal candidate. Good feedback on the case study though.', offerSalary: null, offerDeadline: null }
    ];
    localStorage.setItem('kedgeJobApplications', JSON.stringify(sampleData));
    if(app.applications.length === 0) app.applications = sampleData;
}
