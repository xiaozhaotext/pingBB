"""Restore the verified production runtime, without rebuilding source files."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import tarfile
import tempfile


def sha256(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path, help='New, empty output directory')
    args = parser.parse_args()
    release = Path(__file__).resolve().parent / 'releases' / '20261207-production'
    manifest = json.loads((release / 'snapshot.json').read_text(encoding='utf-8'))
    destination = args.destination.resolve()
    if destination.exists() and any(destination.iterdir()):
        parser.error('Destination must be empty; existing runtime files will not be deleted.')
    with tempfile.TemporaryDirectory() as temporary:
        archive = Path(temporary) / 'snapshot.tar.gz'
        with archive.open('wb') as output:
            for part in manifest['parts']:
                path = release / part['name']
                if sha256(path) != part['sha256']:
                    raise ValueError('Part checksum mismatch: ' + path.name)
                with path.open('rb') as source:
                    shutil.copyfileobj(source, output)
        if sha256(archive) != manifest['archiveSha256']:
            raise ValueError('Archive checksum mismatch')
        destination.mkdir(parents=True, exist_ok=True)
        with tarfile.open(archive) as bundle:
            bundle.extractall(destination, filter='data')
    runtime = json.loads((destination / 'production-snapshot-20261207.json').read_text())
    for name, component in runtime.items():
        root = destination / name
        actual = {str(p.relative_to(root)).replace('\\', '/') for p in root.rglob('*') if p.is_file()} if root.is_dir() else {name}
        if actual != set(component['files']):
            raise ValueError('File list mismatch: ' + name)
        for relative, expected in component['files'].items():
            path = root / relative if root.is_dir() else root
            if sha256(path) != expected:
                raise ValueError('Runtime checksum mismatch: ' + str(path))
    print('Verified production runtime restored to ' + str(destination))


if __name__ == '__main__':
    main()
