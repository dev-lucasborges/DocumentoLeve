const express = require('express');
const multer = require('multer');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

app.use(express.static('public'));
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

const gsLocalPath = path.join(__dirname, 'gs_extracted', 'bin', 'gswin64c.exe');
const gsExecutable = fs.existsSync(gsLocalPath) ? gsLocalPath : 'gs';

app.post('/compress', upload.single('pdf'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    }

    const inputPath = req.file.path;
    const outputPath = path.join('uploads', `compressed_${req.file.filename}.pdf`);
    const level = req.body.level || 'screen';

    const gsLevels = {
        lowest: '/screen',
        low: '/ebook',
        medium: '/printer',
        high: '/prepress',
        default: '/default'
    };

    const pdfSettings = gsLevels[level] || '/screen';

    let resolution = 150;
    if (level === 'lowest') resolution = 72;
    if (level === 'high' || level === 'medium') resolution = 300;

    const gsArgs = [
        '-sDEVICE=pdfwrite',
        '-dCompatibilityLevel=1.4',
        `-dPDFSETTINGS=${pdfSettings}`,
        '-dNOPAUSE',
        '-dQUIET',
        '-dBATCH',
        '-dCompressPages=true',
        '-dCompressFonts=true',
        '-dEmbedAllFonts=false',
        '-dSubsetFonts=true',
        '-dAutoFilterColorImages=false',
        '-dAutoFilterGrayImages=false',
        '-dColorImageFilter=/DCTEncode',
        '-dGrayImageFilter=/DCTEncode',
        '-dMonoImageFilter=/CCITTFaxEncode',
        '-dDownsampleColorImages=true',
        '-dDownsampleGrayImages=true',
        '-dDownsampleMonoImages=true',
        '-dColorImageDownsampleType=/Bicubic',
        '-dGrayImageDownsampleType=/Bicubic',
        '-dMonoImageDownsampleType=/Bicubic',
        '-dColorImageDownsampleThreshold=1.0',
        '-dGrayImageDownsampleThreshold=1.0',
        '-dMonoImageDownsampleThreshold=1.0',

        `-dColorImageResolution=${resolution}`,
        `-dGrayImageResolution=${resolution}`,
        `-dMonoImageResolution=${resolution}`,

        `-sOutputFile=${outputPath}`,
        inputPath
    ];

    const gs = spawn(gsExecutable, gsArgs);

    let errorData = '';

    gs.stderr.on('data', (data) => {
        errorData += data.toString();
    });

    gs.on('close', (code) => {
        if (code !== 0) {
            console.error(`Ghostscript process exited with code ${code}: ${errorData}`);
            if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
            return res.status(500).json({ error: 'Erro ao comprimir PDF.' });
        }

        const stats = fs.statSync(outputPath);
        const compressedSize = stats.size;

        const fileName = req.file.originalname.replace('.pdf', `_compressed_${level}.pdf`);

        res.download(outputPath, fileName, (err) => {
            if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
            if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        });
    });
});

app.listen(port, () => {
    console.log(`DocumentoSevero UI rodando em http://localhost:${port}`);
});
