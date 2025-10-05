document.addEventListener('DOMContentLoaded', () => {
    // 1. Get references to key elements
    const form = document.getElementById('resume-form');
    const resumePreview = document.getElementById('resume-preview');
    const printBtn = document.getElementById('print-btn');
    const addBtns = document.querySelectorAll('.add-btn');

    // 2. Initial setup and listeners
    function setupListeners() {
        const formInputs = form.querySelectorAll('input, textarea');
        formInputs.forEach(input => {
            // Remove/Re-attach the real-time update listener to ALL current inputs
            input.removeEventListener('input', updateResumePreview);
            input.addEventListener('input', updateResumePreview);
        });
    }

    // Attach listeners for adding new sections
    addBtns.forEach(btn => {
        btn.addEventListener('click', () => addSection(btn.dataset.section));
    });

    // 3. Print/Download functionality
    printBtn.addEventListener('click', () => {
        window.print();
    });

    // --- Dynamic Section Adder ---
    function addSection(sectionType) {
        const container = document.getElementById(`${sectionType}-fields`);
        // Use the first entry as the template for cloning
        const template = container.querySelector(`.${sectionType}-entry`);
        if (!template) return;

        // Clone the template (deep clone)
        const newEntry = template.cloneNode(true);
        const newIndex = container.children.length + 1;

        // Update IDs and names for all elements in the clone
        newEntry.setAttribute('data-index', newIndex);
        
        // Remove existing remove button if cloning the first entry
        const existingRemoveBtn = newEntry.querySelector('.remove-btn');
        if (existingRemoveBtn) existingRemoveBtn.remove();
        
        newEntry.querySelectorAll('input, textarea, label, hr').forEach(element => {
            if (element.tagName === 'HR') return;

            const currentId = element.id || element.getAttribute('for');
            if (currentId) {
                // Determine the base name (e.g., job-title, project-name)
                const baseName = currentId.replace(/-\d+$/, '');
                
                if (element.id) element.id = `${baseName}-${newIndex}`;
                if (element.name) element.name = `${baseName}-${newIndex}`;
                if (element.getAttribute('for')) element.setAttribute('for', `${baseName}-${newIndex}`);
            }
            // Clear the value in the new fields
            if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
                element.value = '';
            }
        });
        
        // --- Add a "Remove" button to the new entry ---
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.classList.add('remove-btn');
        removeBtn.textContent = 'Remove';
        // Add inline style for quick visibility and function
        removeBtn.style.cssText = 'background: #dc3545; color: white; border: none; padding: 5px 10px; margin-top: 10px; border-radius: 4px; cursor: pointer; float: right;';
        
        removeBtn.addEventListener('click', () => {
            newEntry.remove();
            reindexFields(container, sectionType);
            updateResumePreview();
        });
        
        // Place the remove button before the <hr>
        const hr = newEntry.querySelector('hr');
        if (hr) hr.before(removeBtn);
        else newEntry.appendChild(removeBtn);

        container.appendChild(newEntry);
        setupListeners(); // Re-attach listeners to the new input fields
        updateResumePreview();
    }

    // Helper to re-index fields after removal
    function reindexFields(container, sectionType) {
        Array.from(container.children).forEach((entry, index) => {
            const newIndex = index + 1;
            entry.setAttribute('data-index', newIndex);
            
            entry.querySelectorAll('input, textarea, label').forEach(element => {
                const currentId = element.id || element.getAttribute('for');
                if (currentId) {
                    const baseName = currentId.replace(/-\d+$/, '');
                    if (element.id) element.id = `${baseName}-${newIndex}`;
                    if (element.name) element.name = `${baseName}-${newIndex}`;
                    if (element.getAttribute('for')) element.setAttribute('for', `${baseName}-${newIndex}`);
                }
            });
        });
    }

    // --- Main Resume Generation Function ---
    function updateResumePreview() {
        
        // Function to collect multiple entries
        function collectEntries(containerId, fieldMap) {
            const entries = [];
            const container = document.getElementById(containerId);
            
            Array.from(container.children).forEach(entry => {
                const data = {};
                const index = entry.getAttribute('data-index');
                
                for (const key in fieldMap) {
                    const inputElement = document.getElementById(`${fieldMap[key]}-${index}`);
                    if (inputElement) {
                        data[key] = inputElement.value;
                    }
                }
                // Only include if at least one core field is present
                if (Object.values(data).some(val => val.trim())) {
                    entries.push(data);
                }
            });
            return entries;
        }

        // 4b. Collect all data
        const data = {
            name: document.getElementById('name').value,
            title: document.getElementById('title').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            linkedin: document.getElementById('linkedin').value,
            github: document.getElementById('github').value,
            skills: document.getElementById('skills').value.split(',').map(s => s.trim()).filter(s => s.length > 0),
            hobbies: document.getElementById('hobbies').value,
            
            education: collectEntries('education-fields', { school: 'school', degree: 'degree', date: 'grad-date' }),

            experience: collectEntries('experience-fields', {
                title: 'job-title',
                company: 'company',
                dates: 'job-dates',
                description: 'job-desc'
            }),

            projects: collectEntries('project-fields', {
                name: 'project-name',
                dates: 'project-dates',
                link: 'project-link',
                description: 'project-desc'
            })
        };

        if (!data.name.trim()) {
            resumePreview.innerHTML = '<p class="placeholder-text">Fill out the form to see your resume here.</p>';
            return;
        }

        let resumeHTML = '';

        // --- Header Section ---
        const contactLinks = [];
        if (data.phone) contactLinks.push(data.phone);
        if (data.email) contactLinks.push(data.email);
        
        if (data.linkedin) contactLinks.push(`<a href="https://${data.linkedin.includes('linkedin') ? '' : 'linkedin.com/in/'}${data.linkedin}" target="_blank">LinkedIn</a>`);
        if (data.github) contactLinks.push(`<a href="https://${data.github.includes('github') ? '' : 'github.com/'}${data.github}" target="_blank">GitHub</a>`);

        resumeHTML += `
            <div class="resume-header">
                <h1>${data.name}</h1>
                ${data.title ? `<p>${data.title}</p>` : ''}
                <div class="contact-info">
                    ${contactLinks.join(' &bull; ')}
                </div>
            </div>
        `;

        // --- Experience Section ---
        if (data.experience.length > 0) {
            resumeHTML += `
                <div class="resume-section">
                    <h3 class="section-title">Professional Experience</h3>
                    ${data.experience.map(exp => {
                        const bullets = exp.description.split('\n')
                                         .map(line => line.trim())
                                         .filter(line => line.length > 0);

                        return `
                            <div class="experience-entry">
                                <h4>
                                    <span>${exp.title} - ${exp.company}</span>
                                    <span>${exp.dates}</span>
                                </h4>
                                ${bullets.length > 0 ? `<ul>${bullets.map(bullet => `<li>${bullet}</li>`).join('')}</ul>` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }
        
        // --- Projects Section ---
        if (data.projects.length > 0) {
            resumeHTML += `
                <div class="resume-section">
                    <h3 class="section-title">Key Projects</h3>
                    ${data.projects.map(proj => {
                        const bullets = proj.description.split('\n')
                                         .map(line => line.trim())
                                         .filter(line => line.length > 0);

                        return `
                            <div class="project-entry">
                                <h4>
                                    <span>${proj.name}</span>
                                    <span>${proj.dates}</span>
                                </h4>
                                ${proj.link ? `<a class="project-link" href="${proj.link}" target="_blank">${proj.link}</a>` : ''}
                                ${bullets.length > 0 ? `<ul>${bullets.map(bullet => `<li>${bullet}</li>`).join('')}</ul>` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }

        // --- Education Section ---
        if (data.education.length > 0) {
            resumeHTML += `
                <div class="resume-section">
                    <h3 class="section-title">Education</h3>
                    ${data.education.map(edu => `
                        <div class="education-entry">
                            <h4>
                                <span>${edu.degree} - ${edu.school}</span>
                                <span>${edu.date}</span>
                            </h4>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        // --- Skills Section ---
        if (data.skills.length > 0) {
            resumeHTML += `
                <div class="resume-section">
                    <h3 class="section-title">Key Skills</h3>
                    <ul class="skills-list">
                        ${data.skills.map(skill => `<li>${skill}</li>`).join('')}
                    </ul>
                </div>
            `;
        }

        // --- Hobbies Section ---
        if (data.hobbies.trim()) {
            resumeHTML += `
                <div class="resume-section">
                    <h3 class="section-title">Hobbies & Interests</h3>
                    <p class="hobbies-text">${data.hobbies}</p>
                </div>
            `;
        }
        
        resumePreview.innerHTML = resumeHTML;
    }

    setupListeners();
    updateResumePreview();
});