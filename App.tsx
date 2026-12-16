import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView,
  ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';

type Store = 'Kroger' | 'Target' | 'Walmart';
type Product = {
  id: string; name: string; store: Store; price: number; target: number;
  history: number[]; checkedAt: string;
};

const STORAGE_KEY = 'pricewatch.products.v1';
const stores: Store[] = ['Kroger', 'Target', 'Walmart'];
const seed: Product[] = [
  { id: 'demo-oatmilk', name: 'Oat Milk, Original (64 oz)', store: 'Kroger', price: 3.49, target: 2.99, history: [3.99, 3.79, 3.79, 3.49, 3.49, 3.69, 3.49], checkedAt: 'Today' },
  { id: 'demo-headphones', name: 'Wireless Headphones', store: 'Target', price: 49.99, target: 39.99, history: [59.99, 59.99, 54.99, 49.99, 54.99, 49.99, 49.99], checkedAt: 'Today' },
  { id: 'demo-coffee', name: 'Ground Coffee (12 oz)', store: 'Walmart', price: 8.97, target: 7.5, history: [9.48, 9.48, 8.97, 8.97, 9.28, 8.97, 8.97], checkedAt: 'Today' },
];

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

function money(value: number) { return `$${value.toFixed(2)}`; }

function MiniChart({ values }: { values: number[] }) {
  const low = Math.min(...values), high = Math.max(...values), span = high - low || 1;
  return <View style={styles.chart} accessibilityLabel="Recent price history">
    {values.map((value, index) => <View key={index} style={styles.barSlot}>
      <View style={[styles.bar, { height: 10 + ((value - low) / span) * 38, backgroundColor: index === values.length - 1 ? '#247A52' : '#B9D9C7' }]} />
    </View>)}
  </View>;
}

export default function App() {
  const [products, setProducts] = useState<Product[]>(seed);
  const [loaded, setLoaded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [store, setStore] = useState<Store>('Kroger');
  const [filter, setFilter] = useState<'All' | Store>('All');

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) setProducts(JSON.parse(saved) as Product[]);
        await Notifications.requestPermissionsAsync();
      } catch { /* The app remains usable if local storage or notification access is unavailable. */ }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => { if (loaded) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(products)).catch(() => {}); }, [products, loaded]);
  const visibleProducts = useMemo(() => filter === 'All' ? products : products.filter(p => p.store === filter), [filter, products]);
  const savings = products.filter(p => p.price <= p.target).length;

  function addProduct() {
    const parsed = Number(target);
    if (!name.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      Alert.alert('Add a product', 'Enter a product name and a valid target price.'); return;
    }
    setProducts(current => [{ id: `${Date.now()}`, name: name.trim(), store, price: 0, target: parsed, history: [], checkedAt: 'Not checked' }, ...current]);
    setName(''); setTarget(''); setAdding(false);
  }

  async function runDemoCheck(product: Product) {
    const nextPrice = product.price > 0 ? Math.max(0.5, Math.round((product.price * 0.88) * 100) / 100) : Math.max(0.5, product.target - 0.25);
    setProducts(current => current.map(p => p.id === product.id ? { ...p, price: nextPrice, history: [...p.history, nextPrice].slice(-12), checkedAt: 'Just now' } : p));
    if (nextPrice <= product.target) {
      try { await Notifications.scheduleNotificationAsync({ content: { title: 'Price drop!', body: `${product.name} at ${product.store} is now ${money(nextPrice)}.` }, trigger: null }); } catch {}
      Alert.alert('Demo price drop', `${product.name} is now ${money(nextPrice)} at ${product.store}.`);
    } else Alert.alert('Demo check complete', `Sample price: ${money(nextPrice)}. Connect a retailer data source for live prices.`);
  }

  return <SafeAreaView style={styles.safe}>
    <StatusBar style="dark" />
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>SMART SHOPPING</Text><Text style={styles.title}>PriceWatch</Text></View>
          <Pressable style={styles.addButton} onPress={() => setAdding(true)}><Text style={styles.addButtonText}>＋ Add item</Text></Pressable>
        </View>
        <View style={styles.summary}><View><Text style={styles.summaryLabel}>TRACKING</Text><Text style={styles.summaryValue}>{products.length} {products.length === 1 ? 'item' : 'items'}</Text></View><View style={styles.summaryDivider} /><View><Text style={styles.summaryLabel}>AT YOUR TARGET</Text><Text style={styles.summaryValue}>{savings} {savings === 1 ? 'deal' : 'deals'}</Text></View><Text style={styles.summaryIcon}>↘</Text></View>
        <View style={styles.sectionHeader}><View><Text style={styles.sectionTitle}>Your watchlist</Text><Text style={styles.subtle}>Prices and history by store</Text></View><Pressable onPress={() => Alert.alert('Price check', 'Live store connections are not configured yet. Use the demo check to preview a price drop.') }><Text style={styles.refresh}>↻ Check</Text></Pressable></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filterContent}>{(['All', ...stores] as const).map(item => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filter, filter === item && styles.filterActive]}><Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text></Pressable>)}</ScrollView>
        {visibleProducts.length === 0 ? <View style={styles.empty}><Text style={styles.emptyIcon}>⌕</Text><Text style={styles.emptyTitle}>Nothing tracked here yet</Text><Text style={styles.subtle}>Add an item and set the price you want to pay.</Text></View> : visibleProducts.map(product => <View key={product.id} style={styles.card}>
          <View style={styles.cardTop}><View style={styles.productCopy}><Text style={styles.store}>{product.store.toUpperCase()}</Text><Text style={styles.productName}>{product.name}</Text></View><Pressable onPress={() => Alert.alert('Remove item?', product.name, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => setProducts(current => current.filter(p => p.id !== product.id)) }])}><Text style={styles.more}>•••</Text></Pressable></View>
          <View style={styles.priceRow}><View><Text style={styles.priceLabel}>CURRENT PRICE</Text><Text style={styles.price}>{product.price > 0 ? money(product.price) : '—'}</Text></View><View style={styles.targetPill}><Text style={styles.targetCaption}>ALERT BELOW</Text><Text style={styles.targetPrice}>{money(product.target)}</Text></View></View>
          {product.history.length > 1 ? <MiniChart values={product.history} /> : <View style={styles.historyPlaceholder}><Text style={styles.subtle}>Price history appears after a price check</Text></View>}
          <View style={styles.cardFooter}><Text style={styles.subtle}>Updated {product.checkedAt}{product.history.length > 1 ? `  ·  ${Math.min(product.history.length, 7)} checks` : ''}</Text><Pressable onPress={() => runDemoCheck(product)} style={styles.checkButton}><Text style={styles.checkButtonText}>Demo check</Text></Pressable></View>
        </View>)}
        <View style={styles.note}><Text style={styles.noteTitle}>Demo mode</Text><Text style={styles.noteText}>Displayed prices are sample data. Live product feeds and background checks need retailer API access and a small secure backend.</Text></View>
        <Text style={styles.footer}>PRICEWATCH  ·  SHOP WITH CONFIDENCE</Text>
      </ScrollView>
      <Modal visible={adding} transparent animationType="slide" onRequestClose={() => setAdding(false)}><View style={styles.modalBackdrop}><View style={styles.modal}><View style={styles.modalHandle} /><Text style={styles.modalTitle}>Track a product</Text><Text style={styles.fieldLabel}>PRODUCT NAME</Text><TextInput value={name} onChangeText={setName} placeholder="e.g. Olive oil, 1 L" style={styles.input} autoCapitalize="sentences" />
        <Text style={styles.fieldLabel}>STORE</Text><View style={styles.storeOptions}>{stores.map(option => <Pressable key={option} onPress={() => setStore(option)} style={[styles.storeOption, store === option && styles.storeOptionActive]}><Text style={[styles.storeOptionText, store === option && styles.storeOptionTextActive]}>{option}</Text></Pressable>)}</View>
        <Text style={styles.fieldLabel}>ALERT ME WHEN PRICE FALLS BELOW</Text><View style={styles.moneyInput}><Text style={styles.dollar}>$</Text><TextInput value={target} onChangeText={setTarget} placeholder="0.00" keyboardType="decimal-pad" style={styles.inputMoney} /></View>
        <Pressable style={styles.saveButton} onPress={addProduct}><Text style={styles.saveButtonText}>Add to watchlist</Text></Pressable><Pressable onPress={() => setAdding(false)} style={styles.cancel}><Text style={styles.cancelText}>Cancel</Text></Pressable>
      </View></View></Modal>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F6F3' }, fill: { flex: 1 }, page: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 36 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }, eyebrow: { color: '#64816E', fontSize: 10, fontWeight: '800', letterSpacing: 1.7 }, title: { color: '#15251C', fontSize: 30, fontWeight: '800', letterSpacing: -1.2, marginTop: 3 },
  addButton: { backgroundColor: '#206A48', paddingHorizontal: 15, paddingVertical: 12, borderRadius: 15 }, addButtonText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  summary: { backgroundColor: '#1D5F42', borderRadius: 22, padding: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 29 }, summaryLabel: { color: '#C2DCCB', fontWeight: '700', letterSpacing: 1, fontSize: 9 }, summaryValue: { color: 'white', fontWeight: '800', fontSize: 19, marginTop: 5 }, summaryDivider: { height: 39, width: 1, backgroundColor: '#54846A', marginHorizontal: 23 }, summaryIcon: { color: '#B5E0C6', fontSize: 32, marginLeft: 'auto' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: '#1D2D23', fontSize: 20, fontWeight: '800' }, subtle: { color: '#849087', fontSize: 11 }, refresh: { color: '#28734E', fontWeight: '700', fontSize: 13 },
  filters: { marginTop: 16, marginBottom: 15, flexGrow: 0 }, filterContent: { gap: 8 }, filter: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 22, backgroundColor: '#E9EDE9' }, filterActive: { backgroundColor: '#1D5F42' }, filterText: { color: '#657168', fontWeight: '600', fontSize: 12 }, filterTextActive: { color: '#FFF' },
  card: { backgroundColor: '#FFF', borderRadius: 20, padding: 17, marginBottom: 12, borderWidth: 1, borderColor: '#E9EDE9' }, cardTop: { flexDirection: 'row', justifyContent: 'space-between' }, productCopy: { flex: 1, paddingRight: 10 }, store: { fontSize: 9, color: '#7F8C82', fontWeight: '800', letterSpacing: 1.2 }, productName: { color: '#1D2D23', fontSize: 15, fontWeight: '700', marginTop: 5 }, more: { color: '#839087', letterSpacing: 2, paddingHorizontal: 5 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }, priceLabel: { color: '#9AA39C', fontWeight: '700', fontSize: 8, letterSpacing: 1 }, price: { color: '#1A2C20', fontSize: 25, fontWeight: '800', marginTop: 3 }, targetPill: { backgroundColor: '#F1F7F2', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'flex-end' }, targetCaption: { color: '#75847A', fontSize: 8, fontWeight: '700', letterSpacing: .7 }, targetPrice: { color: '#23754D', fontWeight: '800', fontSize: 15, marginTop: 3 },
  chart: { height: 63, marginTop: 12, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: 1, borderColor: '#EEF1EE', paddingBottom: 4 }, barSlot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }, bar: { width: 11, borderRadius: 5 }, historyPlaceholder: { height: 63, justifyContent: 'center', alignItems: 'center' }, cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 11 }, checkButton: { backgroundColor: '#F1F6F2', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7 }, checkButtonText: { color: '#26724B', fontSize: 10, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 50 }, emptyIcon: { fontSize: 34, color: '#A6B4A9' }, emptyTitle: { color: '#34483A', fontSize: 16, fontWeight: '700', marginTop: 8, marginBottom: 6 }, note: { backgroundColor: '#EAF0EB', padding: 14, borderRadius: 15, marginTop: 8 }, noteTitle: { color: '#45634F', fontWeight: '800', fontSize: 11, marginBottom: 4 }, noteText: { color: '#67776B', fontSize: 11, lineHeight: 16 }, footer: { color: '#ABB4AD', fontWeight: '700', fontSize: 8, letterSpacing: 1.2, textAlign: 'center', marginTop: 24 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(18,31,22,.36)' }, modal: { backgroundColor: '#F8FAF8', borderTopLeftRadius: 27, borderTopRightRadius: 27, padding: 23, paddingBottom: 30 }, modalHandle: { alignSelf: 'center', backgroundColor: '#D5DDD6', width: 38, height: 4, borderRadius: 4, marginBottom: 19 }, modalTitle: { color: '#1D2D23', fontSize: 23, fontWeight: '800', marginBottom: 22 }, fieldLabel: { color: '#728077', fontSize: 9, fontWeight: '800', letterSpacing: 1, marginBottom: 8, marginTop: 13 }, input: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E1E8E2', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: '#203328', fontSize: 14 }, storeOptions: { flexDirection: 'row', gap: 8 }, storeOption: { paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#EDF1ED', borderRadius: 10 }, storeOptionActive: { backgroundColor: '#206A48' }, storeOptionText: { color: '#627066', fontWeight: '600', fontSize: 12 }, storeOptionTextActive: { color: '#FFF' }, moneyInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E1E8E2', borderRadius: 12, paddingHorizontal: 14 }, dollar: { fontSize: 16, color: '#75847A' }, inputMoney: { flex: 1, paddingVertical: 13, paddingHorizontal: 7, fontSize: 14, color: '#203328' }, saveButton: { backgroundColor: '#206A48', borderRadius: 14, alignItems: 'center', padding: 15, marginTop: 23 }, saveButtonText: { color: '#FFF', fontSize: 14, fontWeight: '800' }, cancel: { alignItems: 'center', padding: 13 }, cancelText: { color: '#738077', fontWeight: '600', fontSize: 12 },
});
