const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const loading = document.getElementById('loading');
const resultBox = document.getElementById('result');
const linkOutput = document.getElementById('link-output');
const copyBtn = document.getElementById('copy-btn');
const errorMsg = document.getElementById('error-message');

dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
        uploadFile(e.dataTransfer.files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
        uploadFile(e.target.files[0]);
    }
});

async function uploadFile(file) {
    errorMsg.classList.add('hidden');
    resultBox.classList.add('hidden');
    dropZone.classList.add('hidden');
    
    if (!file.type.startsWith('image/')) {
        showError('Братишка, это не фотка. Нужны изображения.');
        return;
    }

    const formData = new FormData();
    formData.append('image', file);

    loading.classList.remove('hidden');

    try {
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (response.ok) {
            linkOutput.value = data.url;
            resultBox.classList.remove('hidden');
        } else {
            showError(data.error || 'Произошла какая-то дичь при загрузке.');
        }
    } catch (err) {
        showError('Походу сервер прилег отдохнуть. Попробуй позже.');
        console.error(err);
    } finally {
        loading.classList.add('hidden');
        fileInput.value = '';
        if (resultBox.classList.contains('hidden')) {
            dropZone.classList.remove('hidden');
        }
    }
}

function showError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove('hidden');
    dropZone.classList.remove('hidden');
}

copyBtn.addEventListener('click', () => {
    linkOutput.select();
    linkOutput.setSelectionRange(0, 99999);

    try {
        navigator.clipboard.writeText(linkOutput.value);
        copyBtn.textContent = 'Скопировано!';
        copyBtn.style.background = '#2ed573';
    } catch (err) {
        document.execCommand('copy');
        copyBtn.textContent = 'Скопировано!';
    }

    setTimeout(() => {
        copyBtn.textContent = 'Копировать';
        copyBtn.style.background = '';
    }, 2000);
});