import { CommonModule } from '@angular/common';
import { Component, Output, EventEmitter, Input, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PropertiesService } from '../../../properties.service';

@Component({
  selector: 'app-property-attach-document',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './property-attach-document.html',
  styleUrl: './property-attach-document.css',
})
export class PropertyAttachDocument {

  @Input() propertyId!: string;
  @Input() property: any;

  @Output() close = new EventEmitter<void>();
  @Output() documentSaved = new EventEmitter<any>();

  private propertiesService = inject(PropertiesService);

  document = {
    type: '',
    name: '',
    branch: '',
    assignee: '',
    isPublic: true,
    file: null as File | null
  };

  isUploading = false;
  selectedFile: File | null = null;

  onFileSelected(event: any) {
    if (event.target.files && event.target.files.length > 0) {
      const file = event.target.files[0];
      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > 10) {
        alert('File size exceeds the limit (10MB). Please select a smaller document.');
        event.target.value = '';
        return;
      }
      this.selectedFile = file;
      this.document.file = file;
      if (!this.document.name) {
        this.document.name = file.name.replace(/\.[^/.]+$/, "");
      }
    }
  }

  uploadDocument() {
    if (this.isUploading) return; // double click guard

    if (!this.propertyId) {
      alert('Error: No property selected.');
      return;
    }
    if (!this.document.type) {
      alert('Please select document type.');
      return;
    }
    if (!this.document.name) {
      alert('Please enter document name.');
      return;
    }
    if (!this.selectedFile) {
      alert('Please select a document file to upload.');
      return;
    }

    this.isUploading = true;

    const reader = new FileReader();
    reader.onload = () => {
      const fileUrl = reader.result as string;
      const fileSizeMB = this.selectedFile!.size / (1024 * 1024);
      const sizeStr = fileSizeMB < 1 ? `${Math.round(this.selectedFile!.size / 1024)} KB` : `${fileSizeMB.toFixed(2)} MB`;

      const newDocItem = {
        id: 'doc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        name: this.document.name,
        type: this.document.type,
        branch: this.document.branch || '',
        assignee: this.document.assignee || '',
        isPublic: !!this.document.isPublic,
        url: fileUrl, // base64 -> backend (processLegalDocuments) saves it as /uploads/... file
        size: sizeStr,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      };

      // Existing documents of this property (already saved ones keep their /uploads/... url)
      const existingLegalDocs = Array.isArray(this.property?.legalDocuments) ? [...this.property.legalDocuments] : [];

      // Older documents that were only kept locally (e.g. earlier failed saves) are re-sent too
      const savedDocsRaw = localStorage.getItem(`property_legal_docs_${this.propertyId}`);
      let localDocs: any = {};
      if (savedDocsRaw) {
        try { localDocs = JSON.parse(savedDocsRaw); } catch (e) {}
      }
      const localLegalDocs = Array.isArray(localDocs.legalDocuments) ? localDocs.legalDocuments : [];

      const combinedDocs = [...existingLegalDocs];
      localLegalDocs.forEach((ld: any) => {
        if (!combinedDocs.some(cd => cd.name === ld.name && cd.url === ld.url)) {
          combinedDocs.push(ld);
        }
      });
      combinedDocs.push(newDocItem);

      // Save to backend. Success message ONLY when the server really saved it.
      this.propertiesService.updateProperty(this.propertyId, { legalDocuments: combinedDocs }).subscribe({
        next: (res: any) => {
          this.isUploading = false;

          // Backend returns the saved file path (/uploads/...) instead of base64.
          // The new document is the last item of the saved list.
          const payload = res?.data || res;
          const savedList: any[] = Array.isArray(payload?.legalDocuments) ? payload.legalDocuments : [];
          const savedDoc = savedList.length > 0 ? savedList[savedList.length - 1] : null;

          // Keep id/branch/assignee/isPublic from the form, but use the saved file url
          const docToEmit = savedDoc ? { ...newDocItem, ...savedDoc } : newDocItem;

          alert('Document uploaded and saved successfully.');
          this.documentSaved.emit(docToEmit);
          this.close.emit();
        },
        error: (err) => {
          console.error('Document save failed:', err);
          this.isUploading = false;

          let reason = err?.error?.message || err?.message || 'Server error';
          if (Array.isArray(reason)) reason = reason.join(', ');
          if (err?.status === 413) reason = 'File bahut badi hai (413). Server ki body limit check karo.';
          if (err?.status === 401 || err?.status === 403) reason = 'Login expire ho gaya. Dobara login karo.';
          if (err?.status === 0) reason = 'Server se connection nahi hua.';

          // Do NOT emit documentSaved and do NOT close: the document is not saved.
          alert('Document save nahi hua: ' + reason);
        }
      });
    };
    reader.onerror = () => {
      this.isUploading = false;
      alert('Failed to read document file.');
    };
    reader.readAsDataURL(this.selectedFile);
  }

  cancel() {
    this.close.emit();
  }

}