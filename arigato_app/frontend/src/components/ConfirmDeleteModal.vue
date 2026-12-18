<template>
    <div v-if="isOpen" class="modal" @click.self="$emit('close')">
        <div class="modal-content delete-modal">
            <div class="modal-header delete-header">
                <h2>
                    <i class="fas fa-exclamation-triangle"></i>
                    Confirmation de suppression
                </h2>
                <button class="close-btn" @click="$emit('close')">&times;</button>
            </div>
            
            <div class="delete-body">
                <i class="fas fa-trash-alt delete-icon"></i>
                <h3>Voulez-vous vraiment supprimer {{ itemType }} ?</h3>
                <p v-if="itemName">L'élément <strong>{{ itemName }}</strong> sera définitivement effacé de la base de données.</p>
                <p v-else>Cet élément sera définitivement effacé.</p>
                <p class="warning-text">⚠️ Cette action est irréversible.</p>
            </div>
            
            <div class="delete-actions">
                <button class="btn-cancel" @click="$emit('close')" :disabled="isDeleting">
                    Annuler
                </button>
                <button class="btn-confirm-delete" @click="$emit('confirm')" :disabled="isDeleting">
                    <i v-if="isDeleting" class="fas fa-spinner fa-spin"></i>
                    <i v-else class="fas fa-trash"></i>
                    {{ isDeleting ? 'Suppression...' : 'Supprimer' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script>
export default {
    name: 'ConfirmDeleteModal',
    props: {
        isOpen: { type: Boolean, required: true },
        itemType: { type: String, default: 'cet élément' }, // ex: "cet utilisateur", "ce client", "cette commande"
        itemName: { type: String, default: '' }, // ex: "Adeline ODG" ou "#CMD-001"
        isDeleting: { type: Boolean, default: false }
    },
    emits: ['close', 'confirm']
};
</script>

<style scoped>
.modal {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.6);
    display: flex; align-items: center; justify-content: center;
    z-index: 2000; padding: 1rem;
}
.delete-modal {
    background: white; border-radius: 20px;
    width: 100%; max-width: 420px;
    text-align: center; overflow: hidden;
    box-shadow: 0 10px 30px rgba(0,0,0,0.2);
    animation: modalPop 0.3s ease;
}
@keyframes modalPop {
    0% { transform: scale(0.9); opacity: 0; }
    100% { transform: scale(1); opacity: 1; }
}
.delete-header {
    background: linear-gradient(135deg, #e53e3e, #c53030);
    color: white;
    padding: 1.1rem 1.25rem;
    display: flex; justify-content: center; align-items: center;
    position: relative;
}
.delete-header h2 {
    display: flex; align-items: center; gap: 0.5rem;
    font-size: 1.1rem; margin: 0; color: white;
}
.delete-header .close-btn {
    position: absolute; right: 1rem;
    background: none; border: none;
    font-size: 1.5rem; cursor: pointer;
    color: white; opacity: 0.9;
}
.delete-body {
    padding: 2rem 1.5rem 1rem;
}
.delete-icon {
    font-size: 3rem;
    color: #e53e3e;
    margin-bottom: 1rem;
    opacity: 0.8;
}
.delete-body h3 {
    color: #2d3748;
    font-size: 1.1rem;
    margin-bottom: 0.5rem;
}
.delete-body p {
    color: #718096;
    font-size: 0.85rem;
    line-height: 1.5;
}
.delete-body .warning-text {
    margin-top: 0.75rem;
    color: #c53030;
    font-weight: 600;
    font-size: 0.8rem;
    background: #fff5f5;
    padding: 0.5rem;
    border-radius: 8px;
}
.delete-actions {
    display: flex;
    gap: 0.75rem;
    padding: 1.5rem;
    justify-content: center;
}
.btn-cancel {
    flex: 1;
    padding: 0.65rem 1rem;
    background: #edf2f7;
    color: #4a5568;
    border: none;
    border-radius: 10px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}
.btn-cancel:hover { background: #e2e8f0; }
.btn-confirm-delete {
    flex: 1;
    padding: 0.65rem 1rem;
    background: linear-gradient(135deg, #e53e3e, #c53030);
    color: white;
    border: none;
    border-radius: 10px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    transition: transform 0.2s, box-shadow 0.2s;
}
.btn-confirm-delete:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(229, 62, 62, 0.3);
}
.btn-confirm-delete:disabled {
    opacity: 0.7;
    cursor: not-allowed;
}
</style>