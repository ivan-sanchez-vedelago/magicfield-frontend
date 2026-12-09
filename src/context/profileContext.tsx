'use client';

import { useAuth } from '@/src/context/authContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

type TabType = 'profile' | 'orders';

interface Order {
  id: string;
  orderId: string;
  productName: string;
  variantTags: string | null;
  set: string | null;
  collectorNumber: string | null;
  conditionName: string | null;
  languageName: string | null;
  finishName: string | null;
  quantity: number;
  subtotal: number;
  customerName: string;
  deliveryType: string | null;
  shippingBranchId: number | null;
  shippingBranchCode: string | null;
  shippingBranchName: string | null;
  shippingBranchManual: boolean | null;
  shippingStreet: string | null;
  shippingStreetNumber: string | null;
  shippingFloor: string | null;
  shippingApartment: string | null;
  shippingCity: string | null;
  shippingProvince: string | null;
  shippingPostalCode: string | null;
  saleDate: string;
  status: string;
  unitPrice: number;
}

interface GroupedOrder {
  orderId: string;
  saleDate: string;
  total: number;
  status: string;
  deliveryType: string | null;
  shippingBranchId: number | null;
  shippingBranchCode: string | null;
  shippingBranchName: string | null;
  shippingBranchManual: boolean | null;
  shippingStreet: string | null;
  shippingStreetNumber: string | null;
  shippingFloor: string | null;
  shippingApartment: string | null;
  shippingCity: string | null;
  shippingProvince: string | null;
  shippingPostalCode: string | null;
  items: Order[];
}

export function ProfileContent() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isAuthenticated, isLoading, router]);

  // Leer query param para establecer tab inicial
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'orders') {
      setActiveTab('orders');
    }
  }, [searchParams]);

  // Cargar órdenes cuando se cambia a la pestaña de órdenes
  useEffect(() => {
    if (activeTab === 'orders' && user) {
      fetchOrders();
    }
  }, [activeTab, user]);

  const fetchOrders = async () => {
    setOrdersLoading(true);
    setOrdersError(false);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/orders/user/${user?.id}`,
        { credentials: 'include' }
      );
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      } else {
        setOrdersError(true);
      }
    } catch (error) {
      console.error('Error al cargar órdenes:', error);
      setOrdersError(true);
    } finally {
      setOrdersLoading(false);
    }
  };

  const groupOrdersByOrderId = (): GroupedOrder[] => {
    const grouped: { [key: string]: Order[] } = {};

    orders.forEach((order) => {
      if (!grouped[order.orderId]) {
        grouped[order.orderId] = [];
      }
      grouped[order.orderId].push(order);
    });

    return Object.entries(grouped).map(([orderId, items]) => ({
      orderId,
      saleDate: items[0].saleDate,
      total: items.reduce((sum, item) => sum + item.subtotal, 0),
      status: items[0].status,
      deliveryType: items[0].deliveryType ?? null,
      shippingBranchId: items[0].shippingBranchId ?? null,
      shippingBranchCode: items[0].shippingBranchCode ?? null,
      shippingBranchName: items[0].shippingBranchName ?? null,
      shippingBranchManual: items[0].shippingBranchManual ?? false,
      shippingStreet: items[0].shippingStreet ?? null,
      shippingStreetNumber: items[0].shippingStreetNumber ?? null,
      shippingFloor: items[0].shippingFloor ?? null,
      shippingApartment: items[0].shippingApartment ?? null,
      shippingCity: items[0].shippingCity ?? null,
      shippingProvince: items[0].shippingProvince ?? null,
      shippingPostalCode: items[0].shippingPostalCode ?? null,
      items,
    }));
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/orders/${orderId}/cancel`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user?.id }),
        }
      );
      if (res.ok) {
        fetchOrders();
      } else {
        alert('No se pudo cancelar el pedido');
      }
    } catch (error) {
      console.error('Error al cancelar pedido:', error);
      alert('Error al cancelar el pedido');
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      router.push('/');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
      setIsLoggingOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/account`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (res.ok) {
        await logout();
        router.push('/');
      } else {
        alert('Error al eliminar la cuenta');
        setIsDeleting(false);
      }
    } catch (error) {
      console.error('Error al eliminar cuenta:', error);
      alert('Error al eliminar la cuenta');
      setIsDeleting(false);
    } finally {
      setShowDeleteModal(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="normal_text">Cargando perfil...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="flex-1 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-2xl">
        <div className="box_border">
          <h1 className="main_title_text mb-6">Mi Cuenta</h1>

          {/* Tabs */}
          <div className="flex border-b border-gray-300 mb-6">
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex-1 pb-4 text-center font-medium transition-colors ${
                activeTab === 'profile'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'border-b-2 border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              Mi Perfil
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`flex-1 pb-4 text-center font-medium transition-colors ${
                activeTab === 'orders'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'border-b-2 border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              Mis Pedidos
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="pb-4 border-b border-gray-200">
                <p className="small_text text-gray-600 uppercase tracking-wide">
                  Nombre
                </p>
                <input
                  type="text"
                  value={user.name}
                  className={`input_field w-full mb-6`}
                  disabled={true}
                />

                <p className="small_text text-gray-600 uppercase tracking-wide">
                  Apellido
                </p>
                <input
                  type="text"
                  value={user.lastName}
                  className={`input_field w-full mb-6`}
                  disabled={true}
                />

                <p className="small_text text-gray-600 uppercase tracking-wide">
                  Teléfono
                </p>
                <input
                  type="number"
                  value={user.phone}
                  className={`input_field w-full [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                  disabled={true}
                />
              </div>

              <div className="pb-4 border-b border-gray-200">
                <p className="small_text text-gray-600 uppercase tracking-wide">
                  Email
                </p>
                <input
                  type="email"
                  value={user.email}
                  className={`input_field w-full`}
                  disabled={true}
                />
              </div>

              <div className="pt-2">
                <p className="small_text text-gray-500">
                  Miembro desde: {new Date().toLocaleDateString('es-ES')}
                </p>
              </div>

              <div className="flex flex-col items-center gap-4 mt-6">
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className={`button_danger_secondary medium_button w-full max-w-md`}
                >
                  {isLoggingOut ? 'Cerrando sesión...' : 'Cerrar Sesión'}
                </button>

                <button
                  onClick={() => setShowDeleteModal(true)}
                  disabled={isDeleting}
                  className={`button_danger_primary medium_button w-full max-w-md`}
                >
                  {isDeleting ? 'Eliminando...' : 'Eliminar Cuenta'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div>
              {ordersLoading ? (
                <p className="normal_text text-center py-8">Cargando pedidos...</p>
              ) : ordersError ? (
                <p className="normal_text text-center py-8 text-red-500">
                  No se pudieron cargar los pedidos. Intenta nuevamente.
                </p>
              ) : orders.length === 0 ? (
                <p className="normal_text text-center py-8 text-gray-500">
                  No tienes pedidos aún
                </p>
              ) : (
                <div className="space-y-4">
                  {groupOrdersByOrderId().map((groupedOrder) => {
                    const isExpanded = expandedOrder === groupedOrder.orderId;
                    const orderDate = new Date(groupedOrder.saleDate).toLocaleDateString('es-ES');

                    return (
                      <div
                        key={groupedOrder.orderId}
                        className="border border-gray-300 rounded-lg overflow-hidden"
                      >
                        {/* Header - clickeable */}
                        <button
                          onClick={() =>
                            setExpandedOrder(
                              isExpanded ? null : groupedOrder.orderId
                            )
                          }
                          className="w-full p-4 bg-white hover:bg-gray-50 transition-colors flex justify-between items-center"
                        >
                          <p className="normal_text font-medium">
                            Pedido {orderDate}
                          </p>
                          <div className="flex items-center gap-4">
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                              groupedOrder.status === 'PENDING'
                                ? 'bg-yellow-100 text-yellow-800'
                                : groupedOrder.status === 'COMPLETED'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {groupedOrder.status === 'PENDING' ? 'Pendiente'
                                : groupedOrder.status === 'COMPLETED' ? 'Completado'
                                : 'Cancelado'}
                            </span>
                            <p className="product_price_big_text">
                              ARS$ {groupedOrder.total.toLocaleString('es-ES')}
                            </p>
                            {!isExpanded && (
                              <ChevronDown className="w-6 h-6 flex-shrink-0" />
                            )}
                            {isExpanded && (
                              <ChevronUp className="w-6 h-6 flex-shrink-0" />
                            )}
                          </div>
                        </button>

                        {/* Contenido expandible */}
                        {isExpanded && (
                          <div className="border-t border-gray-300 bg-gray-50 p-4">
                            <div className="space-y-3 mb-4">
                              {groupedOrder.items.map((item) => (
                                <div
                                  key={item.id}
                                  className="flex justify-between bg-white p-4 rounded-2xl border border-gray-200"
                                >
                                  <div className="flex flex-col">
                                    <p className="normal_text font-medium">
                                      {item.productName}
                                      {item.variantTags && item.variantTags.split(', ').map(tag => ` (${tag})`).join('')}
                                    </p>
                                    {(item.set || item.collectorNumber || item.conditionName || item.languageName || item.finishName) && (
                                      <p className="small_text text-gray-500">
                                        {[item.set, item.collectorNumber ? `#${item.collectorNumber}` : null, item.conditionName, item.languageName, item.finishName]
                                          .filter(Boolean)
                                          .join(' · ')}
                                      </p>
                                    )}
                                    <p className="product_price_small_text ">
                                      ARS${' '}
                                      {(item.unitPrice).toLocaleString('es-ES')}
                                    </p>
                                  </div>
                                  <div style={{ alignContent: 'center'}}>
                                    <b className="normal_text text-gray-600" style={{ fontWeight: '700'}}>
                                      x{item.quantity}
                                    </b>
                                  </div>
                                </div>
                              ))}
                            </div>
                            {groupedOrder.deliveryType && (
                              <div className="mb-4 rounded-lg border border-gray-200 bg-white p-4">
                                <p className="small_text mb-2 font-semibold text-gray-600">
                                  Datos de entrega
                                </p>
                                <p className="normal_text">
                                  {groupedOrder.deliveryType === 'RETIRO_RAMOS'
                                    ? 'Retiro en Ramos Mejía'
                                    : groupedOrder.deliveryType === 'RETIRO_FRANCISCO'
                                    ? 'Retiro en Francisco Álvarez'
                                    : groupedOrder.deliveryType === 'ENVIO_DOMICILIO'
                                    ? 'Envío a domicilio'
                                    : groupedOrder.deliveryType === 'ENVIO_ANDREANI'
                                    ? 'Envío a sucursal de Andreani'
                                    : groupedOrder.deliveryType}
                                </p>
                                {groupedOrder.shippingBranchName && (
                                  <p className="small_text font-semibold text-gray-700">
                                    {groupedOrder.shippingBranchName}
                                    {groupedOrder.shippingBranchCode
                                      ? ` (${groupedOrder.shippingBranchCode})`
                                      : ''}
                                  </p>
                                )}
                                {groupedOrder.shippingBranchManual && (
                                  <p className="small_text font-semibold text-amber-700">
                                    La sucursal se ingresó manualmente y se verificará antes de despachar.
                                  </p>
                                )}
                                {(groupedOrder.shippingStreet || groupedOrder.shippingStreetNumber) && (
                                  <p className="small_text text-gray-600">
                                    {[groupedOrder.shippingStreet, groupedOrder.shippingStreetNumber]
                                      .filter(Boolean)
                                      .join(' ')}
                                  </p>
                                )}
                                {groupedOrder.deliveryType === 'ENVIO_DOMICILIO'
                                  && (groupedOrder.shippingFloor || groupedOrder.shippingApartment) && (
                                  <p className="small_text text-gray-600">
                                    {[
                                      groupedOrder.shippingFloor
                                        ? `Piso ${groupedOrder.shippingFloor}`
                                        : null,
                                      groupedOrder.shippingApartment
                                        ? `Departamento ${groupedOrder.shippingApartment}`
                                        : null,
                                    ].filter(Boolean).join(' · ')}
                                  </p>
                                )}
                                {(groupedOrder.shippingCity || groupedOrder.shippingProvince) && (
                                  <p className="small_text text-gray-600">
                                    {[groupedOrder.shippingCity, groupedOrder.shippingProvince]
                                      .filter(Boolean)
                                      .join(', ')}
                                  </p>
                                )}
                                {groupedOrder.shippingPostalCode && (
                                  <p className="small_text text-gray-600">
                                    Código Postal: {groupedOrder.shippingPostalCode}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                        {/* Botón cancelar (solo PENDING) */}
                        {groupedOrder.status === 'PENDING' && (
                          <div className="border-t border-gray-200 p-3 bg-gray-50 flex justify-end">
                            <button
                              onClick={() => handleCancelOrder(groupedOrder.orderId)}
                              className="small_button button_danger_secondary"
                            >
                              Cancelar pedido
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal de confirmación para eliminar cuenta */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="modal_container flex flex-col gap-4">
            <h2 className="modal_title_text">¿Eliminar cuenta?</h2>
            <p className="normal_text text-gray-600">
              Esta acción es irreversible. Se eliminarán todos tus datos incluyendo tu historial de pedidos.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="button_danger_secondary medium_button flex-1"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="button_danger_primary medium_button flex-1"
              >
                {isDeleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
