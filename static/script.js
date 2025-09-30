let lastUrl = '';
let timeoutId = null;
let videoDuration = 0;

// Custom dropdown functionality
function initializeDropdowns() {
    // Format dropdown
    const formatSelected = document.getElementById('format-selected');
    const formatOptions = document.getElementById('format-options');
    const formatSelect = document.getElementById('format');
    
    formatSelected.addEventListener('click', () => {
        formatSelected.classList.toggle('active');
        formatOptions.classList.toggle('show');
    });
    
    formatOptions.addEventListener('click', (e) => {
        if (e.target.classList.contains('dropdown-option')) {
            const value = e.target.getAttribute('data-value');
            const text = e.target.textContent;
            
            // Update selected display
            formatSelected.querySelector('span').textContent = text;
            formatSelected.classList.remove('active');
            formatOptions.classList.remove('show');
            
            // Update hidden select
            formatSelect.value = value;
            
            // Remove previous selected class
            formatOptions.querySelectorAll('.dropdown-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            e.target.classList.add('selected');
            
            // Trigger change event
            formatSelect.dispatchEvent(new Event('change'));
        }
    });
    
    // Quality dropdown
    const qualitySelected = document.getElementById('quality-selected');
    const qualityOptions = document.getElementById('quality-options');
    const qualitySelect = document.getElementById('quality');
    
    qualitySelected.addEventListener('click', () => {
        qualitySelected.classList.toggle('active');
        qualityOptions.classList.toggle('show');
    });
    
    qualityOptions.addEventListener('click', (e) => {
        if (e.target.classList.contains('dropdown-option')) {
            const value = e.target.getAttribute('data-value');
            const text = e.target.textContent;
            
            // Update selected display
            qualitySelected.querySelector('span').textContent = text;
            qualitySelected.classList.remove('active');
            qualityOptions.classList.remove('show');
            
            // Update hidden select
            qualitySelect.value = value;
            
            // Remove previous selected class
            qualityOptions.querySelectorAll('.dropdown-option').forEach(opt => {
                opt.classList.remove('selected');
            });
            e.target.classList.add('selected');
        }
    });
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.custom-dropdown')) {
            document.querySelectorAll('.dropdown-selected').forEach(selected => {
                selected.classList.remove('active');
            });
            document.querySelectorAll('.dropdown-options').forEach(options => {
                options.classList.remove('show');
            });
        }
    });
}

// Initialize dropdowns when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeDropdowns);

// Utility function to show/hide elements
function toggleElements(url, isValidUrl) {
    const settingsContainer = document.querySelector('.settings-container');
    const qualityDropdown = document.getElementById('quality-dropdown');
    const formatSelect = document.getElementById('format');
    const previewContainer = document.getElementById('preview-container');

    if (url && isValidUrl) {
        settingsContainer.style.display = 'flex';
        previewContainer.style.display = 'block';

        if (formatSelect.value !== 'mp3') {
            qualityDropdown.style.display = 'block';
        } else {
            qualityDropdown.style.display = 'none';
        }
    } else {
        settingsContainer.style.display = 'none';
        qualityDropdown.style.display = 'none';
        previewContainer.style.display = 'none';
    }
}

// Handle URL input with debouncing
document.getElementById('url').addEventListener('input', async (event) => {
    const url = event.target.value.trim();
    const videoId = getYouTubeVideoId(url);
    const isValidUrl = url && videoId;

    // Clear previous timeout
    if (timeoutId) {
        clearTimeout(timeoutId);
    }

    toggleElements(url, isValidUrl);

    if (url && isValidUrl && url !== lastUrl) {
        Swal.fire({
            title: 'Carregando dados do vídeo...',
            html: `
                <div class="custom-loading">
                    <div class="loading-spinner"></div>
                    <p style="margin-top: 1rem; color: #8e2de2; font-weight: 500;">
                        Analisando o link do YouTube...
                    </p>
                </div>
            `,
            allowOutsideClick: false,
            showConfirmButton: false,
            background: 'rgba(20, 20, 30, 0.95)',
            backdrop: 'rgba(0, 0, 0, 0.8)',
            customClass: {
                popup: 'custom-swal-popup',
                title: 'custom-swal-title'
            }
        });
        const qualitySelect = document.getElementById('quality');
        const previewFrame = document.getElementById('youtube-preview');
        buttonCrip = document.getElementById('submit');
        qualitySelect.innerHTML = '<option value="">Loading...</option>';

        // Update preview
        previewFrame.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1`;

        // Set a timeout to fetch qualities and video info
        timeoutId = setTimeout(async () => {
            lastUrl = url;
            try {
                // Fetch qualities
                const qualitiesResponse = await fetch('/get-qualities', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url })
                });

                // Fetch video info for duration
                const infoResponse = await fetch('/get_video_info', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ url })
                });

                if (qualitiesResponse.ok) {
                    const data = await qualitiesResponse.json();
                    // Update quality options for both hidden select and custom dropdown
                    qualitySelect.innerHTML = '';
                    const qualityOptions = document.getElementById('quality-options');
                    const qualitySelected = document.getElementById('quality-selected');
                    
                    qualityOptions.innerHTML = '';
                    
                    data.qualities.forEach((quality, index) => {
                        // Update hidden select
                        const option = document.createElement('option');
                        option.value = quality.format_id;
                        option.textContent = quality.quality;
                        qualitySelect.appendChild(option);
                        
                        // Update custom dropdown
                        const dropdownOption = document.createElement('div');
                        dropdownOption.className = 'dropdown-option';
                        dropdownOption.setAttribute('data-value', quality.format_id);
                        dropdownOption.textContent = quality.quality;
                        
                        if (index === 0) {
                            dropdownOption.classList.add('selected');
                            qualitySelected.querySelector('span').textContent = quality.quality;
                            qualitySelect.value = quality.format_id;
                        }
                        
                        qualityOptions.appendChild(dropdownOption);
                    });
                }

                if (infoResponse.ok) {
                    const info = await infoResponse.json();
                    if (info.duration) {
                        setupSliders(info.duration);
                        buttonCrip.style.display = 'block';
                        Swal.close();
                    }
                }
            } catch (error) {
                console.error('Error fetching qualities:', error);
                qualitySelect.innerHTML = '<option value="">Error loading qualities</option>';
            }
        }, 500); // Wait 500ms after last input before fetching
    } else if (!url) {
        lastUrl = '';
        clearElements();
    }
});

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
}

function setupSliders(duration) {
    videoDuration = duration;
    const slidersContainer = document.getElementById('sliders-container');
    const startSlider = document.getElementById('start-slider');
    const endSlider = document.getElementById('end-slider');
    const startTime = document.getElementById('start-time');
    const endTime = document.getElementById('end-time');
    
    // Time input elements
    const startMinutes = document.getElementById('start-minutes');
    const startSeconds = document.getElementById('start-seconds');
    const endMinutes = document.getElementById('end-minutes');
    const endSeconds = document.getElementById('end-seconds');

    startSlider.max = duration;
    startSlider.value = 0;
    endSlider.max = duration;
    endSlider.value = duration;
    
    // Set max values for inputs
    const maxMinutes = Math.floor(duration / 60);
    startMinutes.max = maxMinutes;
    endMinutes.max = maxMinutes;

    updateTimeDisplays();
    
    // Slider event listeners
    startSlider.addEventListener('input', () => {
        updateTimeDisplays();
        updateTimeInputs();
        if (parseInt(startSlider.value) > parseInt(endSlider.value)) {
            endSlider.value = startSlider.value;
            updateTimeDisplays();
            updateTimeInputs();
        }
    });

    endSlider.addEventListener('input', () => {
        updateTimeDisplays();
        updateTimeInputs();
        if (parseInt(endSlider.value) < parseInt(startSlider.value)) {
            startSlider.value = endSlider.value;
            updateTimeDisplays();
            updateTimeInputs();
        }
    });
    
    // Time input validation and event listeners
    function validateAndCorrectInput(input, isSeconds = false) {
        let value = parseInt(input.value) || 0;
        
        // Ensure non-negative values
        if (value < 0) {
            value = 0;
        }
        
        if (isSeconds) {
            // Seconds should be 0-59
            if (value > 59) {
                value = 59;
            }
        } else {
            // Minutes should not exceed video duration
            const maxMinutes = Math.floor(duration / 60);
            if (value > maxMinutes) {
                value = maxMinutes;
            }
        }
        
        input.value = value;
        return value;
    }
    
    function handleTimeInput(sourceInput) {
        // Validate inputs first
        const startMin = validateAndCorrectInput(startMinutes);
        const startSec = validateAndCorrectInput(startSeconds, true);
        const endMin = validateAndCorrectInput(endMinutes);
        const endSec = validateAndCorrectInput(endSeconds, true);
        
        const startTotalSeconds = Math.min(startMin * 60 + startSec, duration);
        let endTotalSeconds = Math.min(endMin * 60 + endSec, duration);
        
        // Ensure start < end
        if (startTotalSeconds >= endTotalSeconds) {
            if (sourceInput === startMinutes || sourceInput === startSeconds) {
                // If user changed start time, adjust end time
                endTotalSeconds = Math.min(startTotalSeconds + 1, duration);
                endMinutes.value = Math.floor(endTotalSeconds / 60);
                endSeconds.value = endTotalSeconds % 60;
            } else {
                // If user changed end time, adjust start time
                const newStartSeconds = Math.max(endTotalSeconds - 1, 0);
                startMinutes.value = Math.floor(newStartSeconds / 60);
                startSeconds.value = newStartSeconds % 60;
                startSlider.value = newStartSeconds;
            }
        }
        
        startSlider.value = Math.min(startTotalSeconds, duration);
        endSlider.value = Math.min(endTotalSeconds, duration);
        updateTimeDisplays();
    }
    
    // Add input validation on keypress to prevent invalid characters
    [startMinutes, startSeconds, endMinutes, endSeconds].forEach(input => {
        input.addEventListener('keypress', (e) => {
            // Only allow numbers
            if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'Tab') {
                e.preventDefault();
            }
        });
        
        input.addEventListener('input', (e) => {
            // Remove any non-numeric characters
            e.target.value = e.target.value.replace(/[^0-9]/g, '');
            handleTimeInput(e.target);
        });
        
        input.addEventListener('blur', (e) => {
            // Final validation on blur
            handleTimeInput(e.target);
        });
        
        input.addEventListener('paste', (e) => {
            // Handle paste events
            e.preventDefault();
            const paste = (e.clipboardData || window.clipboardData).getData('text');
            const numericValue = paste.replace(/[^0-9]/g, '');
            e.target.value = numericValue;
            handleTimeInput(e.target);
        });
    });
    
    function updateTimeDisplays() {
        startTime.textContent = formatTime(startSlider.value);
        endTime.textContent = formatTime(endSlider.value);
    }
    
    function updateTimeInputs() {
        const startValue = parseInt(startSlider.value);
        const endValue = parseInt(endSlider.value);
        
        startMinutes.value = Math.floor(startValue / 60);
        startSeconds.value = startValue % 60;
        endMinutes.value = Math.floor(endValue / 60);
        endSeconds.value = endValue % 60;
    }

    slidersContainer.style.display = 'block';
}

// Handle format changes
document.getElementById('format').addEventListener('change', (event) => {
    const qualityDropdown = document.getElementById('quality-dropdown');
    const format = event.target.value;
    
    if (format === 'mp3') {
        qualityDropdown.style.display = 'none';
    } else {
        // Only show quality if we have a valid URL
        const url = document.getElementById('url').value.trim();
        if (url && getYouTubeVideoId(url)) {
            qualityDropdown.style.display = 'block';
        }
    }
});

document.getElementById('download-form').addEventListener('submit', async (event) => {
    event.preventDefault();

    const url = document.getElementById('url').value;
    if (!getYouTubeVideoId(url)) {
        Swal.fire({
            icon: 'error',
            title: 'Invalid.', 
            text: 'It\'s not a youtube link',
        });
        return;
    }
    const downloadForm = document.getElementById('download-form');
    const downloadButton = document.querySelector('#download-form button');
    const playerContainer = document.getElementById('player-container');
    const downloadLink = document.getElementById('download-link');
    const previewContainer = document.getElementById('preview-container');

    Swal.fire({
        title: 'Processando seu vídeo...',
        html: `
            <div class="custom-loading">
                <div class="loading-spinner processing"></div>
                <p style="margin-top: 1rem; color: #8e2de2; font-weight: 500;">
                    Cortando e convertendo o vídeo...
                </p>
                <div class="progress-bar">
                    <div class="progress-fill"></div>
                </div>
            </div>
        `,
        allowOutsideClick: false,
        showConfirmButton: false,
        background: 'rgba(20, 20, 30, 0.95)',
        backdrop: 'rgba(0, 0, 0, 0.8)',
        customClass: {
            popup: 'custom-swal-popup',
            title: 'custom-swal-title'
        }
    })
    downloadButton.disabled = true;
    playerContainer.style.display = 'none';
    downloadLink.style.display = 'none';
    previewContainer.style.display = 'none';
    downloadForm.style.display = 'none';

    const startTime = document.getElementById('start-slider').value;
    const endTime = document.getElementById('end-slider').value;
    const quality = document.getElementById('quality').value;
    const format = document.getElementById('format').value;

    try {
        const response = await fetch('/download', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url, start_time: startTime, end_time: endTime, quality, format })
        });

        const data = await response.json();
        
        if (response.ok && data.filename) {
            const encodedFilename = encodeURIComponent(data.filename);
            const videoPath = '/static/videos/' + encodedFilename;
            const videoPlayer = document.getElementById('video-player');
            
            // Hide loading indicator and show download link
            Swal.close();
            playerContainer.style.display = 'block';
            downloadLink.href = videoPath;
            downloadLink.style.display = 'block';
            videoPlayer.src = videoPath;

            // Remove the preview container if it exists
            const previewContainer = document.getElementById('preview-container');
            if (previewContainer) {
                previewContainer.style.display = 'none';
            }
        } else {
            alert(data.error || 'An error occurred during download');
            loadingIndicator.style.display = 'none';
        }
    } finally {
        downloadButton.disabled = false;
    }
});

function getYouTubeVideoId(url) {
    const regex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|shorts)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/; 
    const match = url.match(regex);
    return match ? match[1] : null;
}

// Clear elements when URL is empty
function clearElements() {
    const previewContainer = document.getElementById('preview-container');
    const settingsContainer = document.querySelector('.settings-container');
    const submitButton = document.querySelector('#download-form button');
    const qualityDropdown = document.getElementById('quality-dropdown');
    
    previewContainer.style.display = 'none';
    settingsContainer.style.display = 'none';
    submitButton.style.display = 'none';
    qualityDropdown.style.display = 'none';
}
