import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { useAlertStore } from '../../store/alertStore';
import { Colors, Spacing, FontSize, BorderRadius } from '../../utils/colors';

export function CustomAlertModal() {
  const { visible, title, message, buttons, hideAlert } = useAlertStore();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={hideAlert}
    >
      <Pressable style={styles.overlay} onPress={hideAlert}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.actions}>
            {buttons.map((btn, index) => {
              const isDestructive = btn.style === 'destructive';
              const isCancel = btn.style === 'cancel';
              
              let btnStyle = styles.btnDefault;
              let txtStyle = styles.txtDefault;

              if (isDestructive) {
                btnStyle = styles.btnDestructive;
                txtStyle = styles.txtDestructive;
              } else if (isCancel) {
                btnStyle = styles.btnCancel;
                txtStyle = styles.txtCancel;
              }

              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.btn, btnStyle, buttons.length > 2 && styles.btnStacked]}
                  activeOpacity={0.8}
                  onPress={() => {
                    hideAlert();
                    if (btn.onPress) btn.onPress();
                  }}
                >
                  <Text style={[styles.btnText, txtStyle]}>{btn.text}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  card: {
    width: '92%',
    maxWidth: 340,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: BorderRadius.xl,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  btn: {
    flex: 1,
    minWidth: 110,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnStacked: {
    width: '100%',
    flex: 0,
    marginBottom: 8,
  },
  btnText: {
    fontSize: FontSize.base,
    fontWeight: '600',
  },
  btnDefault: {
    backgroundColor: Colors.accent,
  },
  txtDefault: {
    color: Colors.background,
  },
  btnCancel: {
    backgroundColor: 'transparent',
  },
  txtCancel: {
    color: Colors.textSecondary,
  },
  btnDestructive: {
    backgroundColor: Colors.error,
  },
  txtDestructive: {
    color: Colors.background,
  },
});
