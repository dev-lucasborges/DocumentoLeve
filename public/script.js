const dropArea = document.getElementById('drop-area');
const fileElem = document.getElementById('fileElem');
const fileInfo = document.getElementById('file-info');
const fileName = document.getElementById('file-name');
const fileSize = document.getElementById('file-size');
const removeFileBtn = document.getElementById('remove-file');
const btnCompress = document.getElementById('btn-compress');
const loading = document.getElementById('loading');
const result = document.getElementById('result');
const resultText = document.getElementById('result-text');
const btnReset = document.getElementById('btn-reset');

let currentFile = null;

['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    dropArea.addEventListener(eventName, () => dropArea.classList.add('highlight'), false);
});

['dragleave', 'drop'].forEach(eventName => {
    dropArea.addEventListener(eventName, () => dropArea.classList.remove('highlight'), false);
});

dropArea.addEventListener('drop', handleDrop, false);
dropArea.addEventListener('click', () => fileElem.click());

fileElem.addEventListener('change', function () {
    handleFiles(this.files);
});

function handleDrop(e) {
    let dt = e.dataTransfer;
    let files = dt.files;
    handleFiles(files);
}

function handleFiles(files) {
    if (files.length > 0) {
        const file = files[0];
        if (file.type !== 'application/pdf') {
            alert('Por favor, envie apenas arquivos PDF.');
            return;
        }
        currentFile = file;
        fileName.textContent = file.name;
        fileSize.textContent = formatBytes(file.size);

        dropArea.classList.add('hidden');
        fileInfo.classList.remove('hidden');
        btnCompress.disabled = false;
        result.classList.add('hidden');
    }
}

removeFileBtn.addEventListener('click', () => {
    currentFile = null;
    fileElem.value = '';
    fileInfo.classList.add('hidden');
    dropArea.classList.remove('hidden');
    btnCompress.disabled = true;
});

btnCompress.addEventListener('click', async () => {
    if (!currentFile) return;

    const formData = new FormData();
    formData.append('pdf', currentFile);

    const levelOption = document.querySelector('input[name="level"]:checked').value;
    formData.append('level', levelOption);

    loading.classList.remove('hidden');
    btnCompress.disabled = true;

    try {
        const response = await fetch('/compress', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`Erro: ${response.statusText}`);
        }

        const blob = await response.blob();

        const contentDisposition = response.headers.get('Content-Disposition');
        let filename = currentFile.name.replace('.pdf', `_comprimido.pdf`);

        if (contentDisposition && contentDisposition.includes('filename=')) {
            filename = contentDisposition.split('filename=')[1].split(';')[0].replace(/"/g, '');
        }

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();

        const diffSize = currentFile.size - blob.size;
        const percent = ((diffSize / currentFile.size) * 100).toFixed(1);

        resultText.innerHTML = `O arquivo foi comprimido de <strong>${formatBytes(currentFile.size)}</strong> para <strong>${formatBytes(blob.size)}</strong>. <br>Isso significa uma redução de <strong>${Math.max(0, percent)}%</strong>!`;
        result.classList.remove('hidden');

    } catch (err) {
        console.error(err);
        alert('Ocorreu um erro ao comprimir o arquivo.');
    } finally {
        loading.classList.add('hidden');
        btnCompress.disabled = false;
    }
});

btnReset.addEventListener('click', () => {
    removeFileBtn.click();
});

function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
