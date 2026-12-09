'use client';

import { useNavigation } from '@/src/components/navigation/NavigationContext';
import { useCart } from '@/src/context/cartContext';
import { useAuth } from '@/src/context/authContext';
import { formatPrice } from '@/src/utils/formatPrice';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';

type DeliveryOption = '' | 'RETIRO_RAMOS' | 'RETIRO_FRANCISCO' | 'ENVIO_DOMICILIO' | 'ENVIO_ANDREANI';

const NAME_REGEX = /^[A-Za-zÁÉÍÓÚáéíóúñÑ\s]+$/;
const PHONE_REGEX = /^[0-9]+$/;
const DOCUMENT_REGEX = /^[\p{L}\p{N}][\p{L}\p{N} ./-]{0,29}$/u;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AndreaniBranch {
  id: number;
  code: string;
  name: string;
  street: string;
  streetNumber: string;
  city: string;
  province: string;
  postalCode: string;
  openingHours: string;
}

function getBranchLabel(branch: AndreaniBranch) {
  return `${branch.name} — ${branch.street} ${branch.streetNumber}, ${branch.city}, ${branch.province}`;
}

function normalizeSearchValue(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default function CheckoutPage() {

  const { items, total, clearCart, verifyAvailability } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const { startNavigation } = useNavigation();

  const [name, setName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>('RETIRO_RAMOS');
  const [paymentMethod, setPaymentMethod] = useState<'TRANSFERENCIA' | 'EFECTIVO'>('TRANSFERENCIA');
  const [dni, setDni] = useState('');
  const [street, setStreet] = useState('');
  const [streetNumber, setStreetNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [apartment, setApartment] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [andreaniBranches, setAndreaniBranches] = useState<AndreaniBranch[]>([]);
  const [branchSearch, setBranchSearch] = useState('');
  const [selectedBranch, setSelectedBranch] = useState<AndreaniBranch | null>(null);
  const [manualShippingBranch, setManualShippingBranch] = useState(false);
  const [manualBranchStreet, setManualBranchStreet] = useState('');
  const [manualBranchStreetNumber, setManualBranchStreetNumber] = useState('');
  const [manualBranchCity, setManualBranchCity] = useState('');
  const [manualBranchProvince, setManualBranchProvince] = useState('');
  const [manualBranchPostalCode, setManualBranchPostalCode] = useState('');
  const [manualBranchConfirmed, setManualBranchConfirmed] = useState(false);
  const [branchDropdownOpen, setBranchDropdownOpen] = useState(false);
  const [activeBranchIndex, setActiveBranchIndex] = useState(-1);
  const [branchesLoading, setBranchesLoading] = useState(false);
  const [branchesError, setBranchesError] = useState('');
  const [branchesRetryCount, setBranchesRetryCount] = useState(0);

  const isShipping = deliveryOption === 'ENVIO_DOMICILIO' || deliveryOption === 'ENVIO_ANDREANI';

  const [errors, setErrors] = useState({
    name: '', lastName: '', phone: '', email: '',
    dni: '', street: '', streetNumber: '', city: '', province: '', postalCode: '',
    andreaniBranch: ''
  });

  const [touched, setTouched] = useState({
    name: false, lastName: false, phone: false, email: false,
    dni: false, street: false, streetNumber: false, city: false, province: false, postalCode: false,
    andreaniBranch: false
  });

  const [formValid, setFormValid] = useState(false);
  const [loading, setLoading] = useState(false);

  const normalizedBranchSearch = normalizeSearchValue(branchSearch.trim());
  const filteredBranches = andreaniBranches
    .filter(branch => normalizeSearchValue([
      branch.name,
      branch.code,
      branch.street,
      branch.streetNumber,
      branch.city,
      branch.province,
      branch.postalCode
    ].join(' ')).includes(normalizedBranchSearch))
    .slice(0, 8);

  const validate = useCallback(() => {
    const newErrors = {
      name: '', lastName: '', phone: '', email: '',
      dni: '', street: '', streetNumber: '', city: '', province: '', postalCode: '',
      andreaniBranch: ''
    };

    if (name.trim() === '') {
      newErrors.name = 'Este campo es requerido';
    } else if (!NAME_REGEX.test(name)) {
      newErrors.name = 'Nombre invalido';
    }

    if (lastName.trim() === '') {
      newErrors.lastName = 'Este campo es requerido';
    } else if (!NAME_REGEX.test(lastName)) {
      newErrors.lastName = 'Apellido invalido';
    }

    if (phone.trim() === '') {
      newErrors.phone = 'Este campo es requerido';
    } else if (!PHONE_REGEX.test(phone)) {
      newErrors.phone = 'Teléfono invalido';
    }

    if (email.trim() === '') {
      newErrors.email = 'Este campo es requerido';
    } else if (!EMAIL_REGEX.test(email)) {
      newErrors.email = 'Email invalido';
    }

    if (isShipping) {
      if (dni.trim() === '') newErrors.dni = 'Este campo es requerido';
      else if (!DOCUMENT_REGEX.test(dni.trim())) newErrors.dni = 'Documento inválido';
    }

    if (deliveryOption === 'ENVIO_DOMICILIO') {
      if (street.trim() === '') newErrors.street = 'Este campo es requerido';
      if (streetNumber.trim() === '') newErrors.streetNumber = 'Este campo es requerido';
      if (city.trim() === '') newErrors.city = 'Este campo es requerido';
      if (province.trim() === '') newErrors.province = 'Este campo es requerido';

      if (postalCode.trim() === '') newErrors.postalCode = 'Este campo es requerido';
      else if (!PHONE_REGEX.test(postalCode)) newErrors.postalCode = 'Código postal invalido';
    }

    if (deliveryOption === 'ENVIO_ANDREANI') {
      if (manualShippingBranch) {
        const manualBranchFields = [
          manualBranchStreet,
          manualBranchStreetNumber,
          manualBranchCity,
          manualBranchProvince,
          manualBranchPostalCode,
        ];

        if (manualBranchFields.some(value => value.trim() === '')) {
          newErrors.andreaniBranch = 'Completá todos los datos obligatorios de la sucursal';
        } else if (!manualBranchConfirmed) {
          newErrors.andreaniBranch = 'Confirmá que los datos corresponden a un punto habilitado';
        }
      } else if (!selectedBranch) {
        newErrors.andreaniBranch = 'Seleccioná una sucursal de Andreani';
      }
    }

    setErrors(newErrors);

    const basicValid = !Object.values(newErrors).some(e => e !== '');
    setFormValid(basicValid && deliveryOption !== '');
  }, [
    name,
    lastName,
    phone,
    email,
    isShipping,
    deliveryOption,
    dni,
    street,
    streetNumber,
    city,
    province,
    postalCode,
    selectedBranch,
    manualShippingBranch,
    manualBranchStreet,
    manualBranchStreetNumber,
    manualBranchCity,
    manualBranchProvince,
    manualBranchPostalCode,
    manualBranchConfirmed,
  ]);

  useEffect(() => {
    validate();
  }, [validate]);

  useEffect(() => {
    if (deliveryOption !== 'ENVIO_ANDREANI') return;

    let active = true;
    setBranchesLoading(true);
    setBranchesError('');

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/delivery/andreani/branches`)
      .then(async response => {
        if (!response.ok) throw new Error('No se pudo cargar el catálogo de sucursales');
        return response.json();
      })
      .then((branches: AndreaniBranch[]) => {
        if (active) setAndreaniBranches(branches);
      })
      .catch(() => {
        if (active) setBranchesError('No pudimos cargar las sucursales. Intentá nuevamente en unos minutos.');
      })
      .finally(() => {
        if (active) setBranchesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [deliveryOption, branchesRetryCount]);

  useEffect(() => {
    if (isShipping && paymentMethod === 'EFECTIVO') {
      setPaymentMethod('TRANSFERENCIA');
    }
  }, [isShipping, paymentMethod]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setLastName(user.lastName || '');
      setEmail(user.email || '');
      setPhone(user.phone ? user.phone.toString() : '');
    }
  }, [user]);

  async function submitOrder() {
    if (!formValid || (deliveryOption === 'ENVIO_ANDREANI' && !manualShippingBranch && !selectedBranch)) return;
    setLoading(true);

    // Revalidamos stock/existencia por si algo se vendió o eliminó mientras
    // el usuario completaba sus datos.
    const available = await verifyAvailability();
    if (!available) {
      setLoading(false);
      startNavigation();
      router.push('/cart');
      return;
    }

    const body = {
      customerName: name,
      customerLastName: lastName,
      customerPhone: phone,
      customerEmail: email,
      userId: user ? user.id : null,
      deliveryType: deliveryOption,
      customerDni: dni.trim() || null,
      manualShippingBranch: deliveryOption === 'ENVIO_ANDREANI' && manualShippingBranch,
      manualBranchConfirmed: deliveryOption === 'ENVIO_ANDREANI' && manualBranchConfirmed,
      shippingBranchId: deliveryOption === 'ENVIO_ANDREANI' && !manualShippingBranch ? selectedBranch?.id : null,
      shippingBranchCode: deliveryOption === 'ENVIO_ANDREANI'
        ? manualShippingBranch ? null : selectedBranch?.code || null
        : null,
      shippingBranchName: deliveryOption === 'ENVIO_ANDREANI'
        ? manualShippingBranch ? null : selectedBranch?.name || null
        : null,
      shippingStreet: deliveryOption === 'ENVIO_ANDREANI'
        ? manualShippingBranch ? manualBranchStreet.trim() || null : selectedBranch?.street || null
        : deliveryOption === 'ENVIO_DOMICILIO' ? street || null : null,
      shippingStreetNumber: deliveryOption === 'ENVIO_ANDREANI'
        ? manualShippingBranch ? manualBranchStreetNumber.trim() || null : selectedBranch?.streetNumber || null
        : deliveryOption === 'ENVIO_DOMICILIO' ? streetNumber || null : null,
      shippingFloor: deliveryOption === 'ENVIO_DOMICILIO' ? floor.trim() || null : null,
      shippingApartment: deliveryOption === 'ENVIO_DOMICILIO' ? apartment.trim() || null : null,
      shippingCity: deliveryOption === 'ENVIO_ANDREANI'
        ? manualShippingBranch ? manualBranchCity.trim() || null : selectedBranch?.city || null
        : deliveryOption === 'ENVIO_DOMICILIO' ? city || null : null,
      shippingProvince: deliveryOption === 'ENVIO_ANDREANI'
        ? manualShippingBranch ? manualBranchProvince.trim() || null : selectedBranch?.province || null
        : deliveryOption === 'ENVIO_DOMICILIO' ? province || null : null,
      shippingPostalCode: deliveryOption === 'ENVIO_ANDREANI'
        ? manualShippingBranch ? manualBranchPostalCode.trim() || null : selectedBranch?.postalCode || null
        : deliveryOption === 'ENVIO_DOMICILIO' ? postalCode || null : null,
      paymentMethod,
      items: items.map(i => ({
        productId: i.productId,
        quantity: i.quantity
      }))
    };

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/orders/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        if (res.status === 400) {
          throw new Error('No pudimos registrar la sucursal. Revisá sus datos e intentá nuevamente.');
        }
        if (res.status === 502) {
          throw new Error('No pudimos validar la sucursal de Andreani. Intentá nuevamente.');
        }
        throw new Error('Error al procesar la compra');
      }

      clearCart();
      startNavigation();
      router.push('/checkout/success');

    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al procesar compra');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="max-w-xl mx-auto p-6">

        <h1 className="main_title_text mb-2">Datos del comprador</h1>
        <p className="normal_text text-gray-400 mb-6">
          Ingresá tus datos y nos comunicaremos contigo en el corto plazo para coordinar el retiro o envio.
        </p>

        {/* Campos básicos — 1 col en móvil, 2 col en sm+ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">

          <div>
            <input
              placeholder="Nombre"
              className={`input_field ${errors.name && touched.name ? 'border-red-500' : ''}`}
              value={name}
              required
              pattern="[A-Za-zÁÉÍÓÚáéíóúñÑ\s]+"
              onChange={e => setName(e.target.value)}
              onBlur={() => setTouched(prev => ({ ...prev, name: true }))}
            />
            {errors.name && touched.name && (
              <p className="small_text text-red-500 pl-2 mt-1">{errors.name}</p>
            )}
          </div>

          <div>
            <input
              placeholder="Apellido"
              className={`input_field ${errors.lastName && touched.lastName ? 'border-red-500' : ''}`}
              value={lastName}
              required
              pattern="[A-Za-zÁÉÍÓÚáéíóúñÑ\s]+"
              onChange={e => setLastName(e.target.value)}
              onBlur={() => setTouched(prev => ({ ...prev, lastName: true }))}
            />
            {errors.lastName && touched.lastName && (
              <p className="small_text text-red-500 pl-2 mt-1">{errors.lastName}</p>
            )}
          </div>

          <div>
            <input
              placeholder="Teléfono"
              className={`input_field ${errors.phone && touched.phone ? 'border-red-500' : ''}`}
              value={phone}
              required
              inputMode="numeric"
              pattern="[0-9]+"
              onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
              onBlur={() => setTouched(prev => ({ ...prev, phone: true }))}
            />
            {errors.phone && touched.phone && (
              <p className="small_text text-red-500 pl-2 mt-1">{errors.phone}</p>
            )}
          </div>

          <div>
            <input
              placeholder="Email"
              type="email"
              className={`input_field ${errors.email && touched.email ? 'border-red-500' : ''}`}
              value={email}
              required
              onChange={e => setEmail(e.target.value)}
              onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
            />
            {errors.email && touched.email && (
              <p className="small_text text-red-500 pl-2 mt-1">{errors.email}</p>
            )}
          </div>

        </div>

        {/* Método de envío */}
        <div className="mb-6">
          <p className="subtitle_text mb-3">Método de envío</p>
          <div className="input_field grid grid-cols-1 sm:grid-cols-2 gap-2" style={{ backgroundColor: '#ffffff' }}>
            {(
              [
                { value: 'RETIRO_RAMOS', label: 'Retiro en Ramos Mejia' },
                { value: 'RETIRO_FRANCISCO', label: 'Retiro en Francisco Alvarez' },
                { value: 'ENVIO_DOMICILIO', label: 'Envío a domicilio' },
                { value: 'ENVIO_ANDREANI', label: 'Envío a sucursal de Andreani' },
              ] as { value: DeliveryOption; label: string }[]
            ).map(opt => (
              <label key={opt.value} className="flex items-center gap-2 normal_text cursor-pointer">
                <input
                  type="radio"
                  name="deliveryOption"
                  value={opt.value}
                  checked={deliveryOption === opt.value}
                  onChange={() => {
                    setDeliveryOption(opt.value);
                    setBranchDropdownOpen(false);
                    if (opt.value !== 'ENVIO_ANDREANI') {
                      setSelectedBranch(null);
                      setBranchSearch('');
                      setActiveBranchIndex(-1);
                      setManualShippingBranch(false);
                      setManualBranchConfirmed(false);
                      setTouched(prev => ({ ...prev, andreaniBranch: false }));
                    }
                  }}
                  className="cursor-pointer accent-green-700 w-4 h-4"
                />
                {opt.label}
              </label>
            ))}
          </div>
          <p className="small_text text-gray-400 mt-2 pl-1">
            Los envios a sucursales de Andreani suelen ser mas baratos
          </p>
        </div>

        {/* DNI and destination details for shipping methods */}
        {isShipping && (
          <div className="mb-6">
            <p className="subtitle_text mb-3">Datos del destinatario</p>
            <div className="mb-4">
              <input
                placeholder="DNI o documento"
                className={`input_field ${errors.dni && touched.dni ? 'border-red-500' : ''}`}
                value={dni}
                maxLength={30}
                autoComplete="off"
                onChange={e => setDni(e.target.value)}
                onBlur={() => setTouched(prev => ({ ...prev, dni: true }))}
              />
              {errors.dni && touched.dni && (
                <p className="small_text text-red-500 pl-2 mt-1">{errors.dni}</p>
              )}
              </div>

              {deliveryOption === 'ENVIO_ANDREANI' ? (
                manualShippingBranch ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="subtitle_text">Ingresá los datos de la sucursal</p>
                      <p className="small_text text-gray-500 mt-1">
                        Ingresá la dirección del punto. La sucursal quedará pendiente de revisión antes del despacho.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="small_text shrink-0 underline"
                      onClick={() => {
                        setManualShippingBranch(false);
                        setManualBranchConfirmed(false);
                        setBranchSearch('');
                      }}
                    >
                      Buscar en la lista
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <input
                      placeholder="Calle"
                      className="input_field"
                      value={manualBranchStreet}
                      maxLength={120}
                      onChange={event => {
                        setManualBranchStreet(event.target.value);
                        setManualBranchConfirmed(false);
                        setTouched(prev => ({ ...prev, andreaniBranch: true }));
                      }}
                    />
                    <input
                      placeholder="Altura"
                      className="input_field"
                      value={manualBranchStreetNumber}
                      maxLength={30}
                      onChange={event => {
                        setManualBranchStreetNumber(event.target.value);
                        setManualBranchConfirmed(false);
                        setTouched(prev => ({ ...prev, andreaniBranch: true }));
                      }}
                    />
                    <input
                      placeholder="Localidad"
                      className="input_field"
                      value={manualBranchCity}
                      maxLength={100}
                      onChange={event => {
                        setManualBranchCity(event.target.value);
                        setManualBranchConfirmed(false);
                        setTouched(prev => ({ ...prev, andreaniBranch: true }));
                      }}
                    />
                    <input
                      placeholder="Provincia"
                      className="input_field"
                      value={manualBranchProvince}
                      maxLength={100}
                      onChange={event => {
                        setManualBranchProvince(event.target.value);
                        setManualBranchConfirmed(false);
                        setTouched(prev => ({ ...prev, andreaniBranch: true }));
                      }}
                    />
                    <input
                      placeholder="Código postal"
                      className="input_field"
                      value={manualBranchPostalCode}
                      maxLength={20}
                      onChange={event => {
                        setManualBranchPostalCode(event.target.value);
                        setManualBranchConfirmed(false);
                        setTouched(prev => ({ ...prev, andreaniBranch: true }));
                      }}
                    />
                  </div>
                  <label className="flex items-start gap-2 small_text text-gray-700">
                    <input
                      type="checkbox"
                      checked={manualBranchConfirmed}
                      onChange={event => setManualBranchConfirmed(event.target.checked)}
                      className="mt-1 accent-green-700"
                    />
                    <span>
                      Confirmo que es un punto habilitado de Andreani/HOP y que revisé sus datos. Entiendo que se verificarán manualmente antes del despacho.
                    </span>
                  </label>
                  {errors.andreaniBranch && touched.andreaniBranch && (
                    <p className="small_text text-red-500 pl-2 mt-1">{errors.andreaniBranch}</p>
                  )}
                </div>
                  ) : (
                <div
                  className="relative"
                  onBlur={event => {
                    setTouched(prev => ({ ...prev, andreaniBranch: true }));
                    const nextTarget = event.relatedTarget;
                    if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
                      setBranchDropdownOpen(false);
                    }
                  }}
                >
                  <label htmlFor="andreani-branch" className="subtitle_text mb-2 block">
                    Elegí la sucursal Andreani donde vas a retirar tu pedido
                  </label>
                  <p className="small_text text-gray-500 mb-2">
                    Buscá por nombre, localidad, calle o código postal. Si no aparece, podés cargarla para revisión manual.
                  </p>
                  <input
                    id="andreani-branch"
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={branchDropdownOpen}
                    aria-controls="andreani-branch-options"
                    aria-activedescendant={
                      branchDropdownOpen && filteredBranches[activeBranchIndex]
                        ? `andreani-branch-option-${filteredBranches[activeBranchIndex].id}`
                        : undefined
                    }
                    autoComplete="off"
                    placeholder="Buscar sucursal Andreani"
                    className={`input_field ${errors.andreaniBranch && touched.andreaniBranch ? 'border-red-500' : ''}`}
                    value={branchSearch}
                    onFocus={() => setBranchDropdownOpen(true)}
                    onClick={() => {
                      if (selectedBranch) {
                        setSelectedBranch(null);
                        setBranchSearch('');
                        setActiveBranchIndex(-1);
                      }
                      setBranchDropdownOpen(true);
                    }}
                    onChange={event => {
                      setSelectedBranch(null);
                      setBranchSearch(event.target.value);
                      setActiveBranchIndex(-1);
                      setBranchDropdownOpen(true);
                    }}
                    onKeyDown={event => {
                      if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        setBranchDropdownOpen(true);
                        setActiveBranchIndex(index => filteredBranches.length === 0
                          ? 0
                          : Math.min(index + 1, filteredBranches.length - 1));
                      } else if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        setActiveBranchIndex(index => Math.max(index - 1, 0));
                      } else if (event.key === 'Enter' && branchDropdownOpen && filteredBranches[activeBranchIndex]) {
                        event.preventDefault();
                        const branch = filteredBranches[activeBranchIndex];
                        setSelectedBranch(branch);
                        setBranchSearch(getBranchLabel(branch));
                        setBranchDropdownOpen(false);
                        setTouched(prev => ({ ...prev, andreaniBranch: true }));
                      } else if (event.key === 'Escape') {
                        setBranchDropdownOpen(false);
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="small_text mt-2 underline"
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => {
                      setManualShippingBranch(true);
                      setSelectedBranch(null);
                      setBranchSearch('');
                      setBranchDropdownOpen(false);
                      setManualBranchConfirmed(false);
                      setTouched(prev => ({ ...prev, andreaniBranch: true }));
                    }}
                  >
                    No encuentro la sucursal
                  </button>
                  {branchDropdownOpen && (
                    <div
                      className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg"
                    >
                      {branchesLoading && (
                        <p role="status" className="p-3 small_text text-gray-500">
                          Cargando sucursales...
                        </p>
                      )}
                      {branchesError && (
                        <div className="p-3">
                          <p role="alert" className="small_text text-red-600">{branchesError}</p>
                          <button
                            type="button"
                            className="small_text mt-2 underline"
                            onMouseDown={event => event.preventDefault()}
                            onClick={() => setBranchesRetryCount(count => count + 1)}
                          >
                            Reintentar
                          </button>
                        </div>
                      )}
                      {!branchesLoading && !branchesError && filteredBranches.length === 0 && (
                        <p role="status" className="p-3 small_text text-gray-500">
                          No encontramos sucursales que coincidan con la búsqueda.
                        </p>
                      )}
                      {!branchesLoading && !branchesError && filteredBranches.length > 0 && (
                        <div id="andreani-branch-options" role="listbox">
                          {filteredBranches.map((branch, index) => (
                            <button
                              id={`andreani-branch-option-${branch.id}`}
                              key={branch.id}
                              type="button"
                              role="option"
                              aria-selected={selectedBranch?.id === branch.id}
                              className={`block w-full border-b border-gray-100 p-3 text-left last:border-b-0 hover:bg-gray-50 ${
                                activeBranchIndex === index ? 'bg-gray-50' : ''
                              }`}
                              onMouseDown={event => event.preventDefault()}
                              onMouseEnter={() => setActiveBranchIndex(index)}
                              onClick={() => {
                                setSelectedBranch(branch);
                                setBranchSearch(getBranchLabel(branch));
                                setBranchDropdownOpen(false);
                                setTouched(prev => ({ ...prev, andreaniBranch: true }));
                              }}
                            >
                              <span className="normal_text block font-medium">{branch.name}</span>
                              <span className="small_text block text-gray-600">
                                {branch.street} {branch.streetNumber}, {branch.city}, {branch.province} ({branch.postalCode})
                              </span>
                              {branch.openingHours && (
                                <span className="small_text block text-gray-500">{branch.openingHours}</span>
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  {errors.andreaniBranch && touched.andreaniBranch && (
                    <p className="small_text text-red-500 pl-2 mt-1">{errors.andreaniBranch}</p>
                  )}
                  {selectedBranch && (
                    <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3">
                      <p className="small_text font-semibold text-green-900">
                        Sucursal seleccionada{selectedBranch.code ? ` (${selectedBranch.code})` : ''}
                      </p>
                      <p className="small_text text-green-900">{getBranchLabel(selectedBranch)}</p>
                      {selectedBranch.openingHours && (
                        <p className="small_text text-green-800">{selectedBranch.openingHours}</p>
                      )}
                    </div>
                  )}
                </div>
                ) ) : (
                <div className="flex flex-col gap-4">
                  <p className="subtitle_text">Dirección de entrega</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <input
                        placeholder="Calle"
                        className={`input_field ${errors.street && touched.street ? 'border-red-500' : ''}`}
                        value={street}
                        onChange={event => setStreet(event.target.value)}
                        onBlur={() => setTouched(prev => ({ ...prev, street: true }))}
                      />
                      {errors.street && touched.street && (
                        <p className="small_text text-red-500 pl-2 mt-1">{errors.street}</p>
                      )}
                    </div>
                    <div>
                      <input
                        placeholder="Altura"
                        className={`input_field ${errors.streetNumber && touched.streetNumber ? 'border-red-500' : ''}`}
                        value={streetNumber}
                        onChange={event => setStreetNumber(event.target.value)}
                        onBlur={() => setTouched(prev => ({ ...prev, streetNumber: true }))}
                      />
                      {errors.streetNumber && touched.streetNumber && (
                        <p className="small_text text-red-500 pl-2 mt-1">{errors.streetNumber}</p>
                      )}
                    </div>
                    <input
                      placeholder="Piso (Opcional)"
                      className="input_field"
                      value={floor}
                      onChange={event => setFloor(event.target.value)}
                    />
                    <input
                      placeholder="Departamento (Opcional)"
                      className="input_field"
                      value={apartment}
                      onChange={event => setApartment(event.target.value)}
                    />
                    <div>
                      <input
                        placeholder="Localidad"
                        className={`input_field ${errors.city && touched.city ? 'border-red-500' : ''}`}
                        value={city}
                        onChange={event => setCity(event.target.value)}
                        onBlur={() => setTouched(prev => ({ ...prev, city: true }))}
                      />
                      {errors.city && touched.city && (
                        <p className="small_text text-red-500 pl-2 mt-1">{errors.city}</p>
                      )}
                    </div>
                    <div>
                      <input
                        placeholder="Provincia"
                        className={`input_field ${errors.province && touched.province ? 'border-red-500' : ''}`}
                        value={province}
                        onChange={event => setProvince(event.target.value)}
                        onBlur={() => setTouched(prev => ({ ...prev, province: true }))}
                      />
                      {errors.province && touched.province && (
                        <p className="small_text text-red-500 pl-2 mt-1">{errors.province}</p>
                      )}
                    </div>
                    <div>
                      <input
                        placeholder="Código Postal"
                        className={`input_field ${errors.postalCode && touched.postalCode ? 'border-red-500' : ''}`}
                        value={postalCode}
                        inputMode="numeric"
                        pattern="[0-9]+"
                        onChange={event => setPostalCode(event.target.value.replace(/\D/g, ''))}
                        onBlur={() => setTouched(prev => ({ ...prev, postalCode: true }))}
                      />
                      {errors.postalCode && touched.postalCode && (
                        <p className="small_text text-red-500 pl-2 mt-1">{errors.postalCode}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
          </div>
        )}

        {/* Método de pago */}
        <div className="mb-6">
          <p className="subtitle_text mb-3">Método de pago</p>
          <div className="input_field grid grid-cols-1 sm:grid-cols-2 gap-2" style={{ backgroundColor: '#ffffff' }}>
            <label className="flex items-center gap-2 normal_text cursor-pointer">
              <input
                type="radio"
                name="paymentMethod"
                value="TRANSFERENCIA"
                checked={paymentMethod === 'TRANSFERENCIA'}
                onChange={() => setPaymentMethod('TRANSFERENCIA')}
                className="cursor-pointer accent-green-700 w-4 h-4"
              />
              Transferencia
            </label>
            {!isShipping && (
              <label className="flex items-center gap-2 normal_text cursor-pointer">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="EFECTIVO"
                  checked={paymentMethod === 'EFECTIVO'}
                  onChange={() => setPaymentMethod('EFECTIVO')}
                  className="cursor-pointer accent-green-700 w-4 h-4"
                />
                Efectivo
              </label>
            )}
          </div>
        </div>

        <div className="subtitle_text flex items-center mb-2">
          Total:<p className="product_price_big_text px-2">ARS$ {formatPrice(total)}</p>
        </div>

        <div className="text-center">
          <button
            onClick={submitOrder}
            disabled={!formValid || loading}
            className={`button_primary medium_button ${
              (!formValid || loading) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {loading ? 'Procesando...' : 'Confirmar compra'}
          </button>
        </div>

      </div>
    </div>
  );
}